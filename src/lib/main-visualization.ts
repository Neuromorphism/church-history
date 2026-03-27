import { getTraditionSplitHistory, resolveTraditionPathAtYear } from '$lib/lineage';
import { isDoctrineTopicActive, type DoctrineReference } from '$lib/doctrine-types';
import {
	DOCTRINE_TOPIC_INFO,
	GEOGRAPHY_LENS_INFO,
	type DoctrineTopic,
	type GeographyLensId,
	type Split,
	type Tradition
} from '$lib/types';

type SplitStateKind = 'not-yet' | 'elsewhere' | 'continuity' | 'branch';

export interface MainVisualizationSplitState {
	splitId: string;
	title: string;
	year: number;
	state: SplitStateKind;
	pathId: string | null;
	pathLabel: string | null;
	topicIds: DoctrineTopic[];
}

export interface MainVisualizationTraditionNode {
	tradition: Tradition;
	currentPathId: string | null;
	currentPathLabel: string;
	lineageRootId: string;
	lineageRootLabel: string;
	lineageBranchId: string;
	lineageBranchLabel: string;
	emergenceBandId: string;
	emergenceBandLabel: string;
	doctrineCoverage: number;
	splitCount: number;
	branchCount: number;
	topicScores: Record<DoctrineTopic, number>;
	normalizedTopicScores: Record<DoctrineTopic, number>;
	dominantTopicIds: DoctrineTopic[];
	semanticClusterId: string;
	semanticClusterLabel: string;
	semanticClusterTopicIds: DoctrineTopic[];
	splitStates: MainVisualizationSplitState[];
	lensWeight: number;
}

export interface MainVisualizationClusterGroup {
	id: string;
	label: string;
	note: string;
	traditionIds: string[];
	dominantTopicIds: DoctrineTopic[];
}

export interface MainVisualizationTopicColumn {
	id: DoctrineTopic;
	label: string;
	color: string;
}

export interface MainVisualizationSplitColumn {
	id: string;
	title: string;
	year: number;
	topicIds: DoctrineTopic[];
	continuationPathId: string | null;
}

export interface MainVisualizationSimilarityEdge {
	sourceId: string;
	targetId: string;
	score: number;
	sharedTopicIds: DoctrineTopic[];
	sameLineage: boolean;
}

export interface MainVisualizationTopicEdge {
	traditionId: string;
	topicId: DoctrineTopic;
	weight: number;
}

export interface MainVisualizationSplitEdge {
	traditionId: string;
	splitId: string;
	weight: number;
	state: Extract<SplitStateKind, 'continuity' | 'branch'>;
}

export interface MainVisualizationSemanticModel {
	traditions: MainVisualizationTraditionNode[];
	lineageClusters: MainVisualizationClusterGroup[];
	semanticClusters: MainVisualizationClusterGroup[];
	emergenceClusters: MainVisualizationClusterGroup[];
	topicColumns: MainVisualizationTopicColumn[];
	splitColumns: MainVisualizationSplitColumn[];
	similarityEdges: MainVisualizationSimilarityEdge[];
	topicEdges: MainVisualizationTopicEdge[];
	splitEdges: MainVisualizationSplitEdge[];
	selectedTraditionId: string | null;
	geographyLens: GeographyLensId;
	geographyLensLabel: string;
	maxTopicScore: number;
}

const TOPIC_IDS = Object.keys(DOCTRINE_TOPIC_INFO) as DoctrineTopic[];

function createTopicScoreMap(): Record<DoctrineTopic, number> {
	return Object.fromEntries(TOPIC_IDS.map((topicId) => [topicId, 0])) as Record<DoctrineTopic, number>;
}

function clamp(value: number, min = 0, max = 1): number {
	return Math.min(max, Math.max(min, value));
}

function normalizeTopicId(topicId: string): DoctrineTopic | null {
	return TOPIC_IDS.includes(topicId as DoctrineTopic) ? (topicId as DoctrineTopic) : null;
}

function doctrineStatusWeight(status: string): number {
	switch (status) {
		case 'official':
			return 1.55;
		case 'confessional':
			return 1.35;
		case 'common-consensus':
			return 1.1;
		case 'contested':
			return 0.85;
		default:
			return 0.55;
	}
}

function emergenceBand(startYear: number): { id: string; label: string } {
	if (startYear < 500) return { id: 'ancient', label: 'Ancient Foundations' };
	if (startYear < 1500) return { id: 'medieval', label: 'Medieval Continuities' };
	if (startYear < 1700) return { id: 'reformation', label: 'Reformation Families' };
	if (startYear < 1900) return { id: 'modern', label: 'Modern Denominational Waves' };
	return { id: 'contemporary', label: 'Contemporary Renewal Waves' };
}

function dominantTopics(topicScores: Record<DoctrineTopic, number>): DoctrineTopic[] {
	return [...TOPIC_IDS]
		.sort((a, b) => topicScores[b] - topicScores[a])
		.filter((topicId, index) => topicScores[topicId] > 0.24 || index < 2)
		.slice(0, 3);
}

function averageTopicScores(traditionIds: string[], nodeMap: Map<string, MainVisualizationTraditionNode>) {
	const totals = createTopicScoreMap();
	if (!traditionIds.length) return totals;

	for (const traditionId of traditionIds) {
		const node = nodeMap.get(traditionId);
		if (!node) continue;
		for (const topicId of TOPIC_IDS) {
			totals[topicId] += node.normalizedTopicScores[topicId];
		}
	}

	for (const topicId of TOPIC_IDS) {
		totals[topicId] /= traditionIds.length;
	}

	return totals;
}

function cosineSimilarity(left: number[], right: number[]): number {
	let dot = 0;
	let leftNorm = 0;
	let rightNorm = 0;

	for (let index = 0; index < left.length; index += 1) {
		dot += left[index] * right[index];
		leftNorm += left[index] ** 2;
		rightNorm += right[index] ** 2;
	}

	if (!leftNorm || !rightNorm) return 0;
	return dot / Math.sqrt(leftNorm * rightNorm);
}

function buildSemanticClusters(
	traditions: Array<{
		id: string;
		vector: number[];
		lineageRootLabel: string;
		normalizedTopicScores: Record<DoctrineTopic, number>;
	}>,
	nodeMap: Map<string, MainVisualizationTraditionNode>
): MainVisualizationClusterGroup[] {
	if (!traditions.length) return [];

	const clusterCount = Math.max(3, Math.min(5, Math.round(Math.sqrt(traditions.length))));
	const stride = Math.max(1, Math.floor(traditions.length / clusterCount));
	let centroids = Array.from({ length: clusterCount }, (_, index) => traditions[index * stride % traditions.length].vector.slice());
	let assignments = new Array(traditions.length).fill(0);

	for (let iteration = 0; iteration < 8; iteration += 1) {
		assignments = traditions.map((entry) => {
			let bestIndex = 0;
			let bestScore = -Infinity;

			for (let centroidIndex = 0; centroidIndex < centroids.length; centroidIndex += 1) {
				const score = cosineSimilarity(entry.vector, centroids[centroidIndex]);
				if (score > bestScore) {
					bestScore = score;
					bestIndex = centroidIndex;
				}
			}

			return bestIndex;
		});

		centroids = centroids.map((centroid, centroidIndex) => {
			const members = traditions.filter((_, entryIndex) => assignments[entryIndex] === centroidIndex);
			if (!members.length) return centroid;

			return centroid.map((_, featureIndex) => {
				let sum = 0;
				for (const member of members) {
					sum += member.vector[featureIndex];
				}
				return sum / members.length;
			});
		});
	}

	const clusters = centroids
		.map((_, centroidIndex) => {
			const traditionIds = traditions
				.filter((_, entryIndex) => assignments[entryIndex] === centroidIndex)
				.map((entry) => entry.id);
			if (!traditionIds.length) return null;

			const topicAverage = averageTopicScores(traditionIds, nodeMap);
			const lineageCounts = new Map<string, number>();
			for (const traditionId of traditionIds) {
				const tradition = traditions.find((entry) => entry.id === traditionId);
				if (!tradition) continue;
				lineageCounts.set(
					tradition.lineageRootLabel,
					(lineageCounts.get(tradition.lineageRootLabel) ?? 0) + 1
				);
			}
			const dominantLineage =
				[...lineageCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Shared lineage';
			const dominantTopicIds = dominantTopics(topicAverage);
			const dominantTopicLabel = dominantTopicIds
				.slice(0, 2)
				.map((topicId) => DOCTRINE_TOPIC_INFO[topicId].label)
				.join(' + ');

			return {
				id: `semantic-${centroidIndex + 1}`,
				label: dominantTopicLabel || dominantLineage,
				note: `${dominantLineage} traditions with similar split-topic pressure and doctrine coverage.`,
				traditionIds,
				dominantTopicIds
			} satisfies MainVisualizationClusterGroup;
		})
		.filter((cluster): cluster is MainVisualizationClusterGroup => cluster !== null);

	return clusters.sort((left, right) => right.traditionIds.length - left.traditionIds.length);
}

function buildLineageClusters(
	traditions: MainVisualizationTraditionNode[],
	nodeMap: Map<string, MainVisualizationTraditionNode>
): MainVisualizationClusterGroup[] {
	const groups = new Map<string, string[]>();

	for (const tradition of traditions) {
		const lineageKey =
			tradition.lineageRootId === 'western' && tradition.lineageBranchId !== tradition.lineageRootId
				? tradition.lineageBranchId
				: tradition.lineageRootId;
		const traditionIds = groups.get(lineageKey) ?? [];
		traditionIds.push(tradition.tradition.id);
		groups.set(lineageKey, traditionIds);
	}

	return [...groups.entries()]
		.map(([lineageKey, traditionIds]) => {
			const sample = nodeMap.get(traditionIds[0]);
			const topicAverage = averageTopicScores(traditionIds, nodeMap);
			return {
				id: lineageKey,
				label: sample?.lineageRootId === 'western' && sample.lineageBranchId !== sample.lineageRootId
					? sample.lineageBranchLabel
					: (sample?.lineageRootLabel ?? lineageKey),
				note: `${traditionIds.length} tradition${traditionIds.length === 1 ? '' : 's'} sharing the same inherited branch family.`,
				traditionIds,
				dominantTopicIds: dominantTopics(topicAverage)
			} satisfies MainVisualizationClusterGroup;
		})
		.sort((left, right) => right.traditionIds.length - left.traditionIds.length || left.label.localeCompare(right.label));
}

function buildEmergenceClusters(
	traditions: MainVisualizationTraditionNode[],
	nodeMap: Map<string, MainVisualizationTraditionNode>
): MainVisualizationClusterGroup[] {
	const groups = new Map<string, string[]>();

	for (const tradition of traditions) {
		const traditionIds = groups.get(tradition.emergenceBandId) ?? [];
		traditionIds.push(tradition.tradition.id);
		groups.set(tradition.emergenceBandId, traditionIds);
	}

	return [...groups.entries()]
		.map(([bandId, traditionIds]) => {
			const sample = nodeMap.get(traditionIds[0]);
			const topicAverage = averageTopicScores(traditionIds, nodeMap);
			return {
				id: bandId,
				label: sample?.emergenceBandLabel ?? bandId,
				note: `${traditionIds.length} tradition${traditionIds.length === 1 ? '' : 's'} emerging in the same historical wave.`,
				traditionIds,
				dominantTopicIds: dominantTopics(topicAverage)
			} satisfies MainVisualizationClusterGroup;
		})
		.sort((left, right) => {
			const leftYear = nodeMap.get(left.traditionIds[0])?.tradition.start_year ?? 0;
			const rightYear = nodeMap.get(right.traditionIds[0])?.tradition.start_year ?? 0;
			return leftYear - rightYear;
		});
}

export function buildMainVisualizationModel(
	reference: DoctrineReference | null,
	traditionList: Tradition[],
	splitList: Split[],
	selectedTraditionId: string | null,
	geographyLens: GeographyLensId
): MainVisualizationSemanticModel {
	const sortedSplits = [...splitList].sort((a, b) => a.year - b.year);
	const topicColumns = TOPIC_IDS.map((topicId) => ({
		id: topicId,
		label: DOCTRINE_TOPIC_INFO[topicId].label,
		color: DOCTRINE_TOPIC_INFO[topicId].color
	}));
	const splitColumns = sortedSplits.map((split) => ({
		id: split.id,
		title: split.title,
		year: split.year,
		topicIds: (split.topics ?? []).filter((topicId) => TOPIC_IDS.includes(topicId)),
		continuationPathId: split.paths[0]?.id ?? null
	}));

	const pathLabelMap = new Map<string, string>([['root', 'Undivided Church']]);
	for (const split of splitList) {
		for (const path of split.paths) {
			pathLabelMap.set(path.id, path.label);
		}
	}

	const doctrineSignals = new Map<string, Record<DoctrineTopic, number>>();
	const doctrineCoverage = new Map<string, number>();
	const lensWeights = new Map<string, number>();
	const activeDoctrineTopics = reference?.topics.filter(isDoctrineTopicActive) ?? [];

	if (reference) {
		const contextMap = new Map(reference.tradition_contexts.map((context) => [context.tradition_id, context]));
		for (const tradition of traditionList) {
			const context = contextMap.get(tradition.id);
			const lensWeight =
				geographyLens === 'all'
					? 1
					: (context?.geography_weights.find((entry) => entry.region_id === geographyLens)?.weight ?? 0.08);
			lensWeights.set(tradition.id, lensWeight);
		}

		for (const topic of activeDoctrineTopics) {
			const topicId = normalizeTopicId(topic.cluster);
			if (!topicId) continue;
			for (const position of topic.positions) {
				const topicScores = doctrineSignals.get(position.tradition_id) ?? createTopicScoreMap();
				topicScores[topicId] +=
					doctrineStatusWeight(position.status) +
					position.family_ids.length * 0.14 +
					position.basis_source_ids.length * 0.04 +
					position.cross_source_ids.length * 0.02;
				doctrineSignals.set(position.tradition_id, topicScores);
				doctrineCoverage.set(position.tradition_id, (doctrineCoverage.get(position.tradition_id) ?? 0) + 1);
			}
		}
	}

	const traditionNodes = traditionList.map((tradition) => {
		const history = getTraditionSplitHistory(tradition, splitList, { includeInherited: true });
		const encountered = history.filter((decision) => decision.encountered);
		const currentPathId = resolveTraditionPathAtYear(tradition, 2025, splitList, { includeInherited: true });
		const currentPathLabel = pathLabelMap.get(currentPathId ?? 'root') ?? tradition.short_name;
		const lineageRoot = encountered[0];
		const lineageBranch = encountered[1] ?? lineageRoot;
		const band = emergenceBand(tradition.start_year);
		const topicScores = createTopicScoreMap();

		for (const decision of history) {
			if (!decision.encountered) continue;
			const explicitChoice = tradition.choices.some((entry) => entry.split === decision.split.id);
			const baseWeight = decision.inherited ? 0.44 : 0.72;
			const explicitWeight = explicitChoice ? 0.26 : 0.12;
			const branchWeight = decision.resultingPathId !== decision.split.paths[0]?.id ? 0.14 : 0.04;

			for (const topicId of (decision.split.topics ?? []).filter((topicId) => TOPIC_IDS.includes(topicId))) {
				topicScores[topicId] += baseWeight + explicitWeight + branchWeight;
			}
		}

		const doctrineScoreMap = doctrineSignals.get(tradition.id);
		if (doctrineScoreMap) {
			for (const topicId of TOPIC_IDS) {
				topicScores[topicId] += doctrineScoreMap[topicId];
			}
		}

		const totalTopicScore = TOPIC_IDS.reduce((sum, topicId) => sum + topicScores[topicId], 0);
		const normalizedTopicScores = createTopicScoreMap();
		for (const topicId of TOPIC_IDS) {
			normalizedTopicScores[topicId] = totalTopicScore ? topicScores[topicId] / totalTopicScore : 0;
		}

		const splitStates = history.map((decision) => {
			let state: SplitStateKind = 'not-yet';
			if (decision.encountered) {
				state = decision.resultingPathId === decision.split.paths[0]?.id ? 'continuity' : 'branch';
			} else if (decision.priorPathId) {
				state = tradition.start_year > decision.split.year ? 'not-yet' : 'elsewhere';
			}

			return {
				splitId: decision.split.id,
				title: decision.split.title,
				year: decision.split.year,
				state,
				pathId: decision.resultingPathId,
				pathLabel: decision.resultingPathLabel,
				topicIds: (decision.split.topics ?? []).filter((topicId) => TOPIC_IDS.includes(topicId))
			} satisfies MainVisualizationSplitState;
		});

		return {
			tradition,
			currentPathId,
			currentPathLabel,
			lineageRootId: lineageRoot?.resultingPathId ?? 'root',
			lineageRootLabel: lineageRoot?.resultingPathLabel ?? 'Undivided Church',
			lineageBranchId: lineageBranch?.resultingPathId ?? lineageRoot?.resultingPathId ?? 'root',
			lineageBranchLabel: lineageBranch?.resultingPathLabel ?? lineageRoot?.resultingPathLabel ?? 'Undivided Church',
			emergenceBandId: band.id,
			emergenceBandLabel: band.label,
			doctrineCoverage: activeDoctrineTopics.length
				? (doctrineCoverage.get(tradition.id) ?? 0) / activeDoctrineTopics.length
				: 0,
			splitCount: splitStates.filter((state) => state.state === 'continuity' || state.state === 'branch').length,
			branchCount: splitStates.filter((state) => state.state === 'branch').length,
			topicScores,
			normalizedTopicScores,
			dominantTopicIds: dominantTopics(topicScores),
			semanticClusterId: '',
			semanticClusterLabel: '',
			semanticClusterTopicIds: [] as DoctrineTopic[],
			splitStates,
			lensWeight: lensWeights.get(tradition.id) ?? (geographyLens === 'all' ? 1 : 0.08)
		} satisfies MainVisualizationTraditionNode;
	});

	const nodeMap = new Map(traditionNodes.map((node) => [node.tradition.id, node]));
	const lineageIds = [...new Set(traditionNodes.map((node) => node.lineageRootId))];
	const featureVectors = traditionNodes.map((node) => {
		const lineageFeatures = lineageIds.map((lineageId) => (node.lineageRootId === lineageId ? 0.35 : 0));
		const topicFeatures = TOPIC_IDS.map((topicId) => node.normalizedTopicScores[topicId]);
		return {
			id: node.tradition.id,
			vector: [...topicFeatures, ...lineageFeatures, clamp(node.branchCount / 6), clamp(node.doctrineCoverage)],
			lineageRootLabel: node.lineageRootLabel,
			normalizedTopicScores: node.normalizedTopicScores
		};
	});

	const semanticClusters = buildSemanticClusters(featureVectors, nodeMap);
	const semanticClusterMap = new Map<string, MainVisualizationClusterGroup>();
	for (const cluster of semanticClusters) {
		for (const traditionId of cluster.traditionIds) {
			semanticClusterMap.set(traditionId, cluster);
		}
	}
	for (const node of traditionNodes) {
		const cluster = semanticClusterMap.get(node.tradition.id);
		node.semanticClusterId = cluster?.id ?? 'semantic-fallback';
		node.semanticClusterLabel = cluster?.label ?? node.lineageRootLabel;
		node.semanticClusterTopicIds = cluster?.dominantTopicIds ?? node.dominantTopicIds;
	}

	const lineageClusters = buildLineageClusters(traditionNodes, nodeMap);
	const emergenceClusters = buildEmergenceClusters(traditionNodes, nodeMap);
	const similarityEdges: MainVisualizationSimilarityEdge[] = [];

	for (let leftIndex = 0; leftIndex < traditionNodes.length; leftIndex += 1) {
		const left = traditionNodes[leftIndex];
		const leftVector = featureVectors[leftIndex].vector;

		for (let rightIndex = leftIndex + 1; rightIndex < traditionNodes.length; rightIndex += 1) {
			const right = traditionNodes[rightIndex];
			const rightVector = featureVectors[rightIndex].vector;
			const score = cosineSimilarity(leftVector, rightVector);
			if (score < 0.52) continue;

			const sharedTopicIds = TOPIC_IDS.filter(
				(topicId) =>
					left.normalizedTopicScores[topicId] > 0.11 && right.normalizedTopicScores[topicId] > 0.11
			).slice(0, 3);

			similarityEdges.push({
				sourceId: left.tradition.id,
				targetId: right.tradition.id,
				score,
				sharedTopicIds,
				sameLineage: left.lineageRootId === right.lineageRootId
			});
		}
	}

	const topicEdges = traditionNodes.flatMap((node) =>
		TOPIC_IDS.filter((topicId) => node.normalizedTopicScores[topicId] > 0.08).map((topicId) => ({
			traditionId: node.tradition.id,
			topicId,
			weight: node.normalizedTopicScores[topicId]
		}))
	);

	const splitEdges = traditionNodes.flatMap((node) =>
		node.splitStates.flatMap((splitState) => {
			if (splitState.state !== 'continuity' && splitState.state !== 'branch') return [];
			return [
				{
					traditionId: node.tradition.id,
					splitId: splitState.splitId,
					state: splitState.state,
					weight: splitState.state === 'branch' ? 1 : 0.48
				} satisfies MainVisualizationSplitEdge
			];
		})
	);

	return {
		traditions: traditionNodes,
		lineageClusters,
		semanticClusters,
		emergenceClusters,
		topicColumns,
		splitColumns,
		similarityEdges,
		topicEdges,
		splitEdges,
		selectedTraditionId,
		geographyLens,
		geographyLensLabel: GEOGRAPHY_LENS_INFO[geographyLens].label,
		maxTopicScore: Math.max(1, ...traditionNodes.flatMap((node) => TOPIC_IDS.map((topicId) => node.topicScores[topicId])))
	};
}
