import { writable, derived } from 'svelte/store';
import type {
	ChurchEvent,
	DetailTradition,
	DetailTraditionKind,
	Era,
	Category,
	Perspective,
	Split,
	Tradition,
	DeveloperVisualizationType,
	DeveloperVisualizationStyle,
	DeveloperClusterVisualizationStyle,
	DeveloperMatrixVisualizationStyle,
	DeveloperTopologyVisualizationStyle,
	DeveloperLabelDensity,
	DeveloperSplitEmphasis,
	DeveloperBeliefVisualizationStyle,
	GeographyLensId
} from './types';
import type { DoctrineReference } from './doctrine-types';

export const events = writable<ChurchEvent[]>([]);
export const splits = writable<Split[]>([]);
export const traditions = writable<Tradition[]>([]);
export const detailTraditions = writable<DetailTradition[]>([]);
export const doctrineReference = writable<DoctrineReference | null>(null);
export const doctrineLoadError = writable('');
export const selectedEvent = writable<ChurchEvent | null>(null);
export const selectedSplit = writable<Split | null>(null);
export const selectedDetailTradition = writable<DetailTradition | null>(null);
export const comparisonTraditionA = writable<string | null>(null);
export const comparisonTraditionB = writable<string | null>(null);
export const developerOptionsEnabled = writable(true);
export const developerVisualizationType = writable<DeveloperVisualizationType>('timeline');
export const developerVisualizationStyle = writable<DeveloperVisualizationStyle>('lineage-lines');
export const developerClusterVisualizationStyle =
	writable<DeveloperClusterVisualizationStyle>('lineage-clusters');
export const developerMatrixVisualizationStyle =
	writable<DeveloperMatrixVisualizationStyle>('split-matrix');
export const developerTopologyVisualizationStyle =
	writable<DeveloperTopologyVisualizationStyle>('split-web');
export const developerBeliefVisualizationStyle =
	writable<DeveloperBeliefVisualizationStyle>('doctrine-matrix');
export const developerLabelDensity = writable<DeveloperLabelDensity>('balanced');
export const developerSplitEmphasis = writable<DeveloperSplitEmphasis>('structural');
export const selectedGeographyLens = writable<GeographyLensId>('united-states');
export const selectedEra = writable<Era | null>(null);
export const selectedCategories = writable<Set<Category>>(new Set());
export const perspective = writable<Perspective>('neutral');
export const searchQuery = writable('');
export const minImportance = writable(1);
export const showDetailTraditions = writable(false);
export const expandedTimelinePaths = writable<Set<string>>(new Set(['root']));
export const selectedDetailTraditionKinds = writable<Set<DetailTraditionKind>>(new Set());
export const selectedTradition = writable<string | null>(null); // tradition ID
export const traditionSearchQuery = writable('');

// Zoom state: year range visible on screen
export const viewStart = writable(0);
export const viewEnd = writable(2050);

export const filteredEvents = derived(
	[events, selectedEra, selectedCategories, searchQuery, minImportance],
	([$events, $selectedEra, $selectedCategories, $searchQuery, $minImportance]) => {
		let filtered = $events;

		if ($selectedEra) {
			filtered = filtered.filter((e) => e.era === $selectedEra);
		}

		if ($selectedCategories.size > 0) {
			filtered = filtered.filter((e) => $selectedCategories.has(e.category));
		}

		if ($minImportance > 1) {
			filtered = filtered.filter((e) => e.importance >= $minImportance);
		}

		if ($searchQuery) {
			const q = $searchQuery.toLowerCase();
			filtered = filtered.filter(
				(e) =>
					e.title.toLowerCase().includes(q) ||
					e.summary.toLowerCase().includes(q) ||
					e.figures?.some((f) => f.toLowerCase().includes(q)) ||
					e.tags?.some((t) => t.toLowerCase().includes(q)) ||
					e.location.toLowerCase().includes(q)
			);
		}

		return filtered.sort((a, b) => a.year - b.year);
	}
);

// Compute stream topology: which traditions are grouped together at each time period
export interface StreamGroup {
	pathId: string;
	traditions: string[]; // tradition IDs
	startYear: number;
	endYear: number;
	isMainStream: boolean; // true if the selected tradition is in this group
	offsetFromMain: number; // vertical offset (0 = main, positive = above, negative = below)
	splitId?: string; // which split created this group (if any)
}

export const streamTopology = derived(
	[splits, traditions, selectedTradition, expandedTimelinePaths],
	([$splits, $traditions, $selectedTradition, $expandedTimelinePaths]) => {
		if (!$traditions.length || !$splits.length) return [];

		const sortedSplits = [...$splits].sort((a, b) => a.year - b.year);
		const allTraditionIds = $traditions.map((t) => t.id);

		// Build a choice lookup: tradition -> split -> path
		const choiceMap = new Map<string, Map<string, string>>();
		for (const t of $traditions) {
			const m = new Map<string, string>();
			for (const c of t.choices) {
				m.set(c.split, c.path);
			}
			choiceMap.set(t.id, m);
		}

		// Start: all traditions in the "root" group
		// Groups: Map<pathId, Set<traditionId>>
		let groups = new Map<string, Set<string>>();
		groups.set('root', new Set(allTraditionIds));

		const segments: StreamGroup[] = [];
		let prevYear = 30; // start of Christianity

		for (const split of sortedSplits) {
			// Emit segments for the period before this split
			for (const [pathId, tradIds] of groups) {
				if (tradIds.size === 0) continue;
				segments.push({
					pathId,
					traditions: [...tradIds],
					startYear: prevYear,
					endYear: split.year,
					isMainStream: $selectedTradition ? tradIds.has($selectedTradition) : false,
					offsetFromMain: 0,
					splitId: undefined
				});
			}

			// Find which group contains traditions that have choices for this split.
			// If the user has not expanded that branch yet, keep the branch collapsed.
			const parentGroup = groups.get(split.parent);
			const shouldExpandPath =
				split.parent === 'root' || $expandedTimelinePaths.has(split.parent);
			if (!parentGroup || parentGroup.size === 0 || !shouldExpandPath) {
				prevYear = split.year;
				continue;
			}

			// Now subdivide the parent group based on each tradition's choice
			const subgroups = new Map<string, Set<string>>();
			for (const path of split.paths) {
				subgroups.set(path.id, new Set());
			}

			for (const tid of parentGroup) {
				const choice = choiceMap.get(tid)?.get(split.id);
				if (choice && subgroups.has(choice)) {
					subgroups.get(choice)!.add(tid);
				} else {
					// Tradition doesn't have a choice for this split -
					// put them in the first path (default/main continuation)
					subgroups.get(split.paths[0].id)!.add(tid);
				}
			}

			// Remove the parent group and add the subgroups
			groups.delete(split.parent);
			for (const [pathId, tradIds] of subgroups) {
				if (tradIds.size > 0) {
					groups.set(pathId, tradIds);
				}
			}

			prevYear = split.year;
		}

		// Emit final segments from last split to present
		for (const [pathId, tradIds] of groups) {
			if (tradIds.size === 0) continue;
			segments.push({
				pathId,
				traditions: [...tradIds],
				startYear: prevYear,
				endYear: 2025,
				isMainStream: $selectedTradition ? tradIds.has($selectedTradition) : false,
				offsetFromMain: 0
			});
		}

		const mergedSegments: StreamGroup[] = [];
		for (const segment of segments) {
			const previous = mergedSegments.at(-1);
			const sameTraditions =
				previous?.traditions.length === segment.traditions.length &&
				previous.traditions.every((traditionId, index) => traditionId === segment.traditions[index]);

			if (
				previous &&
				previous.pathId === segment.pathId &&
				previous.endYear === segment.startYear &&
				sameTraditions
			) {
				previous.endYear = segment.endYear;
				continue;
			}

			mergedSegments.push({ ...segment, traditions: [...segment.traditions] });
		}

		// Assign vertical offsets: main stream = 0, others offset based on split order
		if ($selectedTradition) {
			let nextAbove = 1;
			let nextBelow = -1;
			for (const seg of mergedSegments) {
				if (seg.isMainStream) {
					seg.offsetFromMain = 0;
				} else {
					// Alternate above/below
					if (nextAbove <= Math.abs(nextBelow)) {
						seg.offsetFromMain = nextAbove;
						nextAbove++;
					} else {
						seg.offsetFromMain = nextBelow;
						nextBelow--;
					}
				}
			}
		}

		return mergedSegments;
	}
);
