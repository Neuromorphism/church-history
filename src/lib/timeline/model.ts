import { CATEGORY_INFO, ERA_INFO } from '$lib/types';
import type {
	ChurchEvent,
	DetailTradition,
	DetailTraditionKind,
	DeveloperLabelDensity,
	DeveloperSplitEmphasis,
	DoctrineTopic,
	Split,
	Tradition
} from '$lib/types';
import { resolveTraditionPathAtYear } from '$lib/lineage';

export interface TimelineBounds {
	plotLeft: number;
	plotRight: number;
	plotWidth: number;
	chartTop: number;
	chartBottom: number;
	chartHeight: number;
	chartMid: number;
}

export interface TimelineTick {
	year: number;
	x: number;
}

export interface TimelineEraRegion {
	x: number;
	w: number;
	color: string;
	label: string;
}

export interface TimelineSegment {
	id: string;
	pathId: string;
	traditions: string[];
	startYear: number;
	endYear: number;
	x1: number;
	x2: number;
	y: number;
	parentY: number;
	curvesFromParent: boolean;
	color: string;
	label: string;
	labelX: number;
	showLabel: boolean;
	isFocus: boolean;
	traditionCount: number;
	canExpand: boolean;
	expandX: number | null;
	expandLabel: string | null;
}

export interface TimelineSplitMarker {
	id: string;
	split: Split;
	x: number;
	parentY: number;
	childYs: number[];
	labelY: number;
	title: string;
	year: number;
	showLabel: boolean;
	isSelected: boolean;
	primaryTopic: DoctrineTopic | null;
	topics: DoctrineTopic[];
}

export interface TimelineEventAnnotation {
	id: string;
	event: ChurchEvent;
	x: number;
	anchorY: number;
	labelY: number;
	lineEndY: number;
	side: 'top' | 'bottom';
	color: string;
	radius: number;
	drawLabel: boolean;
	labelText: string;
	isSelected: boolean;
}

export interface TimelineDetailTraditionMarker {
	id: string;
	detailTradition: DetailTradition;
	x: number;
	y: number;
	baseY: number;
	showLabel: boolean;
	isSelected: boolean;
	parentTraditionColor: string;
}

export interface TimelineDetailTraditionStream {
	id: string;
	detailTradition: DetailTradition;
	x1: number;
	x2: number;
	y: number;
	parentY: number;
	labelX: number;
	labelAnchor: 'start' | 'end';
	showLabel: boolean;
	isSelected: boolean;
	parentTraditionColor: string;
	hasEndpoint: boolean;
	endpointX: number;
}

export interface TimelineSemanticModel {
	bounds: TimelineBounds;
	ticks: TimelineTick[];
	eraRegions: TimelineEraRegion[];
	segments: TimelineSegment[];
	splitMarkers: TimelineSplitMarker[];
	eventAnnotations: TimelineEventAnnotation[];
	detailTraditionStreams: TimelineDetailTraditionStream[];
	detailTraditionMarkers: TimelineDetailTraditionMarker[];
	focusLabel: string;
}

interface PathLayout {
	laneMap: Map<string, number>;
	labelMap: Map<string, string>;
	parentMap: Map<string, string>;
	birthSplit: Map<string, Split>;
	sortedSplits: Split[];
	leafCount: number;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

function trimText(text: string, maxLength: number): string {
	return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function alternatingOffset(index: number, spacing: number, includeZero = false): number {
	if (includeZero) {
		if (index === 0) return 0;
		const step = Math.ceil(index / 2) * spacing;
		return index % 2 === 1 ? step : -step;
	}

	const step = (Math.floor(index / 2) + 1) * spacing;
	return index % 2 === 0 ? -step : step;
}

function detailFamilyBucket(kind: DetailTraditionKind): string {
	switch (kind) {
		case 'jurisdiction':
		case 'province':
		case 'rite':
			return 'structural';
		case 'denomination':
			return 'denominations';
		case 'order':
			return 'orders';
		case 'network':
		case 'movement':
			return 'networks';
		case 'church':
			return 'churches';
		default:
			return kind;
	}
}

function detailFamilyPriority(bucket: string): number {
	switch (bucket) {
		case 'structural':
			return 0;
		case 'denominations':
			return 1;
		case 'orders':
			return 2;
		case 'networks':
			return 3;
		case 'churches':
			return 4;
		default:
			return 9;
	}
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
	const normalized = hex.replace('#', '');
	const value =
		normalized.length === 3
			? normalized
					.split('')
					.map((part) => part + part)
					.join('')
			: normalized;

	return {
		r: Number.parseInt(value.slice(0, 2), 16),
		g: Number.parseInt(value.slice(2, 4), 16),
		b: Number.parseInt(value.slice(4, 6), 16)
	};
}

function blendColors(colors: string[]): string {
	if (!colors.length) return '#6b6966';

	const total = colors.reduce(
		(acc, color) => {
			const rgb = hexToRgb(color);
			return {
				r: acc.r + rgb.r,
				g: acc.g + rgb.g,
				b: acc.b + rgb.b
			};
		},
		{ r: 0, g: 0, b: 0 }
	);

	const average = {
		r: Math.round(total.r / colors.length),
		g: Math.round(total.g / colors.length),
		b: Math.round(total.b / colors.length)
	};

	return `rgb(${average.r} ${average.g} ${average.b})`;
}

function getTickYears(rangeStart: number, rangeEnd: number): number[] {
	const yearRange = rangeEnd - rangeStart;
	const ticks: number[] = [];
	let interval = 200;

	if (yearRange <= 60) interval = 5;
	else if (yearRange <= 120) interval = 10;
	else if (yearRange <= 300) interval = 25;
	else if (yearRange <= 700) interval = 50;
	else if (yearRange <= 1200) interval = 100;

	const start = Math.ceil(rangeStart / interval) * interval;
	for (let year = start; year <= rangeEnd; year += interval) {
		ticks.push(year);
	}
	return ticks;
}

function buildPathLayout(splitList: Split[]): PathLayout {
	const sortedSplits = [...splitList].sort((a, b) => a.year - b.year);
	const childrenByParent = new Map<string, string[]>();
	const labelMap = new Map<string, string>([['root', 'Undivided Church']]);
	const parentMap = new Map<string, string>();
	const birthSplit = new Map<string, Split>();

	for (const split of sortedSplits) {
		childrenByParent.set(
			split.parent,
			split.paths.map((path) => path.id)
		);

		for (const path of split.paths) {
			labelMap.set(path.id, path.label);
			parentMap.set(path.id, split.parent);
			birthSplit.set(path.id, split);
		}
	}

	const laneMap = new Map<string, number>();
	let nextLeaf = 0;

	function assignLane(pathId: string): number {
		const children = childrenByParent.get(pathId) ?? [];
		if (!children.length) {
			const lane = nextLeaf++;
			laneMap.set(pathId, lane);
			return lane;
		}

		const childLanes = children.map(assignLane);
		const lane = childLanes.reduce((sum, child) => sum + child, 0) / childLanes.length;
		laneMap.set(pathId, lane);
		return lane;
	}

	assignLane('root');

	return {
		laneMap,
		labelMap,
		parentMap,
		birthSplit,
		sortedSplits,
		leafCount: Math.max(nextLeaf, 1)
	};
}

function getSegmentLabel(
	pathId: string,
	traditionIds: string[],
	labelMap: Map<string, string>,
	traditionMap: Map<string, Tradition>
): string {
	if (pathId === 'root') return 'Undivided Church';
	if (traditionIds.length === 1) {
		return traditionMap.get(traditionIds[0])?.short_name ?? labelMap.get(pathId) ?? pathId;
	}
	return labelMap.get(pathId) ?? `${traditionIds.length} traditions`;
}

function getSegmentColor(
	traditionIds: string[],
	isFocus: boolean,
	focusTradition: Tradition | null,
	traditionMap: Map<string, Tradition>
): string {
	if (isFocus && focusTradition) {
		return focusTradition.color;
	}

	if (traditionIds.length === 1) {
		return traditionMap.get(traditionIds[0])?.color ?? '#6b6966';
	}

	const colors = traditionIds
		.map((id) => traditionMap.get(id)?.color)
		.filter((color): color is string => Boolean(color));

	return blendColors(colors);
}

function shouldDrawEventLabel(
	labelDensity: DeveloperLabelDensity,
	isSelected: boolean,
	importance: number,
	pixelsPerYear: number,
	visibleEventCount: number
): boolean {
	if (isSelected) return true;

	switch (labelDensity) {
		case 'sparse':
			return importance >= 5 || pixelsPerYear > 2.6 || visibleEventCount <= 7;
		case 'dense':
			return importance >= 3 || pixelsPerYear > 0.8 || visibleEventCount <= 18;
		default:
			return importance >= 4 || pixelsPerYear > 1.25 || visibleEventCount <= 10;
	}
}

function splitLabelGap(
	labelDensity: DeveloperLabelDensity,
	splitEmphasis: DeveloperSplitEmphasis
): number {
	if (splitEmphasis === 'dramatic') return 42;
	if (labelDensity === 'dense') return 50;
	if (labelDensity === 'sparse') return 92;
	return 64;
}

export function yearLabel(year: number): string {
	if (year < 0) return `${Math.abs(year)} BC`;
	if (year === 0) return '1 AD';
	return `${year}`;
}

export function buildTimelineSemanticModel(
	topology: Array<{
		pathId: string;
		traditions: string[];
		startYear: number;
		endYear: number;
	}>,
	eventList: ChurchEvent[],
	splitList: Split[],
	traditionList: Tradition[],
	detailTraditionList: DetailTradition[],
	expandedPaths: Set<string>,
	showDetailTraditions: boolean,
	detailKindFilters: Set<DetailTraditionKind>,
	focusTraditionId: string | null,
	activeDetailTraditionId: string | null,
	activeEvent: ChurchEvent | null,
	activeSplit: Split | null,
	rangeStart: number,
	rangeEnd: number,
	w: number,
	h: number,
	labelDensity: DeveloperLabelDensity,
	splitEmphasis: DeveloperSplitEmphasis
): TimelineSemanticModel {
	const plotLeft = 28;
	const plotRight = Math.max(plotLeft + 40, w - 28);
	const plotWidth = Math.max(1, plotRight - plotLeft);
	const yearRange = Math.max(1, rangeEnd - rangeStart);
	const verticalZoom = yearRange <= 180 ? 0.1 : yearRange <= 420 ? 0.14 : 0.19;
	const verticalBottomPadding = yearRange <= 180 ? 0.13 : yearRange <= 420 ? 0.17 : 0.22;
	const chartTop = clamp(h * verticalZoom, 52, 132);
	const chartBottom = Math.max(chartTop + 120, h - clamp(h * verticalBottomPadding, 68, 148));
	const chartHeight = Math.max(1, chartBottom - chartTop);
	const chartMid = chartTop + chartHeight / 2;
	const tree = buildPathLayout(splitList);
	const traditionMap = new Map(traditionList.map((tradition) => [tradition.id, tradition]));
	const focusTradition = focusTraditionId ? (traditionMap.get(focusTraditionId) ?? null) : null;
	const splitByYear = new Map<number, Split[]>();
	const childSplitByParent = new Map<string, Split>();

	for (const split of tree.sortedSplits) {
		const current = splitByYear.get(split.year) ?? [];
		current.push(split);
		splitByYear.set(split.year, current);
		if (!childSplitByParent.has(split.parent)) {
			childSplitByParent.set(split.parent, split);
		}
	}

	function yearToX(year: number): number {
		return plotLeft + ((year - rangeStart) / yearRange) * plotWidth;
	}

	function pathToY(pathId: string): number {
		const lane = tree.laneMap.get(pathId) ?? tree.laneMap.get('root') ?? 0;
		if (tree.leafCount <= 1) {
			return chartMid;
		}
		return chartTop + (lane / (tree.leafCount - 1)) * chartHeight;
	}

	const ticks = getTickYears(rangeStart, rangeEnd).map((year) => ({
		year,
		x: yearToX(year)
	}));

	const eraRegions = Object.entries(ERA_INFO)
		.filter(([_, info]) => info.end > rangeStart && info.start < rangeEnd)
		.map(([_, info]) => {
			const start = Math.max(info.start, rangeStart);
			const end = Math.min(info.end, rangeEnd);
			return {
				x: yearToX(start),
				w: yearToX(end) - yearToX(start),
				color: info.color,
				label: info.label
			};
		});

	const segments: TimelineSegment[] = topology
		.filter((segment) => segment.endYear >= rangeStart && segment.startYear <= rangeEnd)
		.map((segment) => {
			const x1 = yearToX(Math.max(segment.startYear, rangeStart));
			const x2 = yearToX(Math.min(segment.endYear, rangeEnd));
			const y = pathToY(segment.pathId);
			const birthSplit = tree.birthSplit.get(segment.pathId);
			const curvesFromParent =
				birthSplit !== undefined &&
				birthSplit.year === segment.startYear &&
				birthSplit.year >= rangeStart &&
				Math.abs(pathToY(tree.parentMap.get(segment.pathId) ?? 'root') - y) > 1;
			const parentY = curvesFromParent ? pathToY(tree.parentMap.get(segment.pathId) ?? 'root') : y;
			const isFocus = focusTraditionId ? segment.traditions.includes(focusTraditionId) : false;
			const color = getSegmentColor(segment.traditions, isFocus, focusTradition, traditionMap);
			const label = getSegmentLabel(segment.pathId, segment.traditions, tree.labelMap, traditionMap);
			const hiddenChildSplit = childSplitByParent.get(segment.pathId);
			const canExpand =
				Boolean(hiddenChildSplit) &&
				!expandedPaths.has(segment.pathId) &&
				hiddenChildSplit!.year <= rangeEnd &&
				hiddenChildSplit!.year < segment.endYear;
			const expandX = hiddenChildSplit
				? clamp(yearToX(hiddenChildSplit.year), x1 + 18, x2 - 18)
				: null;

			return {
				id: `${segment.pathId}-${segment.startYear}-${segment.endYear}`,
				pathId: segment.pathId,
				traditions: segment.traditions,
				startYear: segment.startYear,
				endYear: segment.endYear,
				x1,
				x2,
				y,
				parentY,
				curvesFromParent,
				color,
				label,
				labelX: x1 + (x2 - x1) / 2,
				showLabel:
					x2 - x1 >
					(labelDensity === 'dense'
						? segment.traditions.length === 1
							? 54
							: 80
						: labelDensity === 'sparse'
							? segment.traditions.length === 1
								? 84
								: 112
							: segment.traditions.length === 1
								? 68
								: 96),
				isFocus,
				traditionCount: segment.traditions.length,
				canExpand,
				expandX: canExpand ? expandX : null,
				expandLabel: canExpand ? hiddenChildSplit!.paths.map((path) => path.label).join(' / ') : null
			};
		})
		.filter((segment) => segment.x2 > segment.x1 + 1);

	const visibleSplits = tree.sortedSplits.filter(
		(split) =>
			split.year >= rangeStart &&
			split.year <= rangeEnd &&
			(split.parent === 'root' || expandedPaths.has(split.parent))
	);
	const labelGap = splitLabelGap(labelDensity, splitEmphasis);

	const splitMarkers: TimelineSplitMarker[] = visibleSplits.map((split, index) => {
		const x = yearToX(split.year);
		const parentY = pathToY(split.parent);
		const previousX = index > 0 ? yearToX(visibleSplits[index - 1].year) : -Infinity;
		const nextX =
			index < visibleSplits.length - 1 ? yearToX(visibleSplits[index + 1].year) : Infinity;
		const childYs = split.paths.map((path) => pathToY(path.id));
		const labelY = Math.max(chartTop + 14, Math.min(parentY, ...childYs) - 14);

		return {
			id: split.id,
			split,
			x,
			parentY,
			childYs,
			labelY,
			title: split.title,
			year: split.year,
			showLabel: x - previousX > labelGap && nextX - x > labelGap,
			isSelected: activeSplit?.id === split.id,
			primaryTopic: split.topics?.[0] ?? null,
			topics: split.topics ?? []
		};
	});

	function activeSegmentsAtYear(year: number) {
		return topology.filter((segment) => year >= segment.startYear && year <= segment.endYear);
	}

	function explicitAnchorY(event: ChurchEvent): number | null {
		const active = activeSegmentsAtYear(event.year);

		if (event.stream_path) {
			let pathId: string | undefined = event.stream_path;
			while (pathId) {
				const exactPath = active.find((segment) => segment.pathId === pathId);
				if (exactPath) {
					return pathToY(exactPath.pathId);
				}
				pathId = tree.parentMap.get(pathId);
			}
		}

		if (event.stream_traditions?.length) {
			const sharedSegment = active
				.filter((segment) =>
					event.stream_traditions!.every((traditionId) => segment.traditions.includes(traditionId))
				)
				.sort((a, b) => a.traditions.length - b.traditions.length)[0];

			if (sharedSegment) {
				return pathToY(sharedSegment.pathId);
			}

			const relatedSegments = active.filter((segment) =>
				segment.traditions.some((traditionId) => event.stream_traditions!.includes(traditionId))
			);

			if (relatedSegments.length) {
				const yValues = relatedSegments.map((segment) => pathToY(segment.pathId));
				return yValues.reduce((sum, value) => sum + value, 0) / yValues.length;
			}
		}

		return null;
	}

	function pickAnchorY(event: ChurchEvent): number {
		const explicitY = explicitAnchorY(event);
		if (explicitY !== null) return explicitY;

		const active = activeSegmentsAtYear(event.year);

		if (focusTraditionId) {
			const focusSegment = active.find((segment) => segment.traditions.includes(focusTraditionId));
			if (focusSegment) {
				return pathToY(focusSegment.pathId);
			}
		}

		const sameYearSplit = splitByYear.get(event.year)?.[0];
		if (sameYearSplit && event.category === 'schisms') {
			return pathToY(sameYearSplit.parent);
		}

		if (sameYearSplit && (event.category === 'councils' || event.importance >= 4)) {
			return pathToY(sameYearSplit.parent);
		}

		if (!active.length) return chartMid;

		const dominant = [...active].sort((a, b) => {
			const countDelta = b.traditions.length - a.traditions.length;
			if (countDelta !== 0) return countDelta;
			return Math.abs(pathToY(a.pathId) - chartMid) - Math.abs(pathToY(b.pathId) - chartMid);
		})[0];

		return pathToY(dominant.pathId);
	}

	const visibleEvents = [...eventList]
		.filter((event) => event.year >= rangeStart && event.year <= rangeEnd)
		.sort((a, b) => a.year - b.year || b.importance - a.importance);

	const topRows: number[] = [];
	const bottomRows: number[] = [];
	const maxRowsPerSide = 3;

	function assignRow(side: 'top' | 'bottom', x: number, labelWidth: number): number {
		const rows = side === 'top' ? topRows : bottomRows;
		for (let row = 0; row < maxRowsPerSide; row += 1) {
			const neededLeft = x - labelWidth / 2 - 14;
			if ((rows[row] ?? -Infinity) <= neededLeft) {
				rows[row] = x + labelWidth / 2 + 14;
				return row;
			}
		}
		return -1;
	}

	const pixelsPerYear = plotWidth / yearRange;
	const eventAnnotations: TimelineEventAnnotation[] = visibleEvents.map((event, index) => {
		const x = yearToX(event.year);
		const anchorY = pickAnchorY(event);
		const color = CATEGORY_INFO[event.category]?.color ?? '#c9a96e';
		const isSelected = activeEvent?.id === event.id;
		const prefersTop =
			anchorY < chartMid - 12 ? 'top' : anchorY > chartMid + 12 ? 'bottom' : index % 2 === 0 ? 'top' : 'bottom';
		let side: 'top' | 'bottom' = event.annotation_side ?? prefersTop;
		const wantsLabel = shouldDrawEventLabel(
			labelDensity,
			isSelected,
			event.importance,
			pixelsPerYear,
			visibleEvents.length
		);
		const fullLabel =
			isSelected || pixelsPerYear > 4.5
				? `${event.year} ${event.title}`
				: `${event.year} ${trimText(event.title, 32)}`;
		let drawLabel = wantsLabel;
		let row = 0;

		if (drawLabel) {
			const labelWidth = clamp(fullLabel.length * 6.2, 56, 220);
			row = assignRow(side, x, labelWidth);

			if (row === -1) {
				side = side === 'top' ? 'bottom' : 'top';
				row = assignRow(side, x, labelWidth);
			}

			if (row === -1) {
				drawLabel = false;
			}
		}

		const labelY = drawLabel
			? side === 'top'
				? chartTop - 18 - row * 18
				: chartBottom + 24 + row * 18
			: anchorY;

		return {
			id: event.id,
			event,
			x,
			anchorY,
			labelY,
			lineEndY: drawLabel ? labelY + (side === 'top' ? 7 : -9) : anchorY,
			side,
			color,
			radius: isSelected ? 7 : 3 + event.importance * 0.8,
			drawLabel,
			labelText: fullLabel,
			isSelected
		};
	});

	const detailLabelThreshold = yearRange <= 240;
	const detailFamilyBandSpacing = yearRange <= 140 ? 42 : yearRange <= 260 ? 34 : 26;
	const detailWithinFamilySpacing = yearRange <= 140 ? 16 : yearRange <= 260 ? 13 : 10;
	const detailOffsetById = new Map<string, number>();

	const visibleDetailTraditions = detailTraditionList.filter((detailTradition) => {
		const detailEnd = detailTradition.end_year ?? 2025;
		const overlapsRange = detailEnd >= rangeStart && detailTradition.start_year <= rangeEnd;
		const kindMatches =
			detailKindFilters.size === 0 || detailKindFilters.has(detailTradition.kind);
		if (detailTradition.id === activeDetailTraditionId) return overlapsRange;
		if (!showDetailTraditions) return false;
		return overlapsRange && kindMatches;
	});

	const detailTraditionsByParent = new Map<string, DetailTradition[]>();
	for (const detailTradition of visibleDetailTraditions) {
		const current = detailTraditionsByParent.get(detailTradition.parent_tradition_id) ?? [];
		current.push(detailTradition);
		detailTraditionsByParent.set(detailTradition.parent_tradition_id, current);
	}

	for (const [parentId, details] of detailTraditionsByParent) {
		const sortedDetails = [...details].sort((a, b) => {
			const bucketA = detailFamilyBucket(a.kind);
			const bucketB = detailFamilyBucket(b.kind);
			if (detailFamilyPriority(bucketA) !== detailFamilyPriority(bucketB)) {
				return detailFamilyPriority(bucketA) - detailFamilyPriority(bucketB);
			}
			if (a.kind !== b.kind) return a.kind.localeCompare(b.kind);
			if (a.start_year !== b.start_year) return a.start_year - b.start_year;
			return a.short_name.localeCompare(b.short_name);
		});

		const familyKeys = [...new Set(sortedDetails.map((detail) => `${parentId}:${detailFamilyBucket(detail.kind)}`))];
		const familyOffsets = new Map<string, number>();
		familyKeys.forEach((familyKey, index) => {
			familyOffsets.set(familyKey, alternatingOffset(index, detailFamilyBandSpacing));
		});

		const detailsByFamily = new Map<string, DetailTradition[]>();
		for (const detailTradition of sortedDetails) {
			const familyKey = `${parentId}:${detailFamilyBucket(detailTradition.kind)}`;
			const current = detailsByFamily.get(familyKey) ?? [];
			current.push(detailTradition);
			detailsByFamily.set(familyKey, current);
		}

		for (const [familyKey, familyDetails] of detailsByFamily) {
			const familyBaseOffset = familyOffsets.get(familyKey) ?? -detailFamilyBandSpacing;
			familyDetails.forEach((detailTradition, index) => {
				const withinFamilyOffset = alternatingOffset(index, detailWithinFamilySpacing, true);
				detailOffsetById.set(detailTradition.id, familyBaseOffset + withinFamilyOffset);
			});
		}
	}

	const detailTraditionStreams: TimelineDetailTraditionStream[] = visibleDetailTraditions.flatMap(
		(detailTradition) => {
			const parentTradition = traditionMap.get(detailTradition.parent_tradition_id);
			if (!parentTradition) return [];

			const detailEnd = detailTradition.end_year ?? 2025;
			const verticalOffset = detailOffsetById.get(detailTradition.id) ?? -detailFamilyBandSpacing;
			const parentSegments = topology
				.filter(
					(segment) =>
						segment.traditions.includes(parentTradition.id) &&
						segment.endYear >= detailTradition.start_year &&
						segment.startYear <= detailEnd
				)
				.sort((a, b) => a.startYear - b.startYear);
			const visibleParentSegments = parentSegments
				.map((segment) => ({
					segment,
					visibleStart: Math.max(segment.startYear, detailTradition.start_year, rangeStart),
					visibleEnd: Math.min(segment.endYear, detailEnd, rangeEnd)
				}))
				.filter(({ visibleStart, visibleEnd }) => visibleEnd > visibleStart);

			let previousY: number | null = null;

			return visibleParentSegments
				.map(({ segment, visibleStart, visibleEnd }, index) => {
					const baseY = pathToY(segment.pathId);
					const y = clamp(baseY + verticalOffset, chartTop + 18, chartBottom - 18);
					const x1 = yearToX(visibleStart);
					const x2 = yearToX(visibleEnd);
					const parentY = previousY ?? baseY;
					previousY = y;
					const isSelected = detailTradition.id === activeDetailTraditionId;
					const isLastVisible = index === visibleParentSegments.length - 1;
					const labelAnchor = x2 > plotRight - 116 ? 'end' : 'start';
					const labelX = labelAnchor === 'end' ? x2 - 8 : Math.min(plotRight - 8, x2 + 8);

					return {
						id: detailTradition.id,
						detailTradition,
						x1,
						x2,
						y,
						parentY,
						labelX,
						labelAnchor,
						showLabel:
							isLastVisible &&
							(showDetailTraditions ? detailLabelThreshold || isSelected : isSelected),
						isSelected,
						parentTraditionColor: parentTradition.color,
						hasEndpoint:
							isLastVisible &&
							detailTradition.end_year !== undefined &&
							detailTradition.end_year >= rangeStart &&
							detailTradition.end_year <= rangeEnd,
						endpointX: x2
					} satisfies TimelineDetailTraditionStream;
				})
				.filter((stream): stream is TimelineDetailTraditionStream => Boolean(stream));
		}
	);

	const detailTraditionMarkers: TimelineDetailTraditionMarker[] = visibleDetailTraditions
		.map((detailTradition) => {
			const parentTradition = traditionMap.get(detailTradition.parent_tradition_id);
			if (!parentTradition) return null;

			const streamSegments = detailTraditionStreams.filter((stream) => stream.id === detailTradition.id);
			if (!streamSegments.length) return null;

			const firstStream = streamSegments[0];
			const pathId =
				resolveTraditionPathAtYear(parentTradition, Math.max(detailTradition.start_year, rangeStart), splitList, {
					includeInherited: true
				}) ?? 'root';
			const baseY = pathToY(pathId);

			return {
				id: detailTradition.id,
				detailTradition,
				x: yearToX(clamp(detailTradition.start_year, rangeStart, rangeEnd)),
				y: firstStream.y,
				baseY,
				showLabel:
					(showDetailTraditions ? detailLabelThreshold : false) ||
					detailTradition.id === activeDetailTraditionId,
				isSelected: detailTradition.id === activeDetailTraditionId,
				parentTraditionColor: parentTradition.color
			} satisfies TimelineDetailTraditionMarker;
		})
		.filter((marker): marker is TimelineDetailTraditionMarker => Boolean(marker));

	return {
		bounds: {
			plotLeft,
			plotRight,
			plotWidth,
			chartTop,
			chartBottom,
			chartHeight,
			chartMid
		},
		ticks,
		eraRegions,
		segments,
		splitMarkers,
		eventAnnotations,
		detailTraditionStreams,
		detailTraditionMarkers,
		focusLabel: focusTradition?.short_name ?? 'All traditions'
	};
}
