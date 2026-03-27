import { getTraditionSplitHistory } from '$lib/lineage';
import type {
	DoctrineAuthorityProfile,
	DoctrineNearAgreement,
	DoctrinePosition,
	DoctrineReference,
	DoctrineRegionalMovement,
	DoctrineSource,
	DoctrineTraditionContext,
	DoctrineTopicBundle,
	DoctrineViewpointFamily
} from '$lib/doctrine-types';
import { isDoctrineTopicActive } from '$lib/doctrine-types';
import type { GeographyLensId, Split, Tradition, DoctrineTopic as SplitDoctrineTopic } from '$lib/types';

export type DoctrineTopicRelation = 'shared' | 'near' | 'different' | 'missing';

export interface DoctrinePositionSummary {
	position: DoctrinePosition;
	authorityProfile: DoctrineAuthorityProfile | null;
	basisSources: DoctrineSource[];
	crossSources: DoctrineSource[];
	families: DoctrineViewpointFamily[];
}

export interface DoctrineTopicComparisonRow {
	topic: DoctrineTopicBundle;
	relation: DoctrineTopicRelation;
	traditionA: DoctrinePositionSummary | null;
	traditionB: DoctrinePositionSummary | null;
	sharedFamilies: DoctrineViewpointFamily[];
	aOnlyFamilies: DoctrineViewpointFamily[];
	bOnlyFamilies: DoctrineViewpointFamily[];
	nearAgreements: DoctrineNearAgreement[];
	evidenceSplits: Split[];
	evidenceCount: number;
	regionalMovements: DoctrineRegionalMovement[];
	regionalBoost: number;
}

export interface DoctrineComparisonModel {
	traditionA: Tradition;
	traditionB: Tradition;
	traditionContextA: DoctrineTraditionContext | null;
	traditionContextB: DoctrineTraditionContext | null;
	topicRows: DoctrineTopicComparisonRow[];
	regionalMovements: DoctrineRegionalMovement[];
	differenceSplits: Split[];
	regionalBiasApplied: boolean;
	geographyLens: GeographyLensId;
	relationCounts: Record<DoctrineTopicRelation, number>;
	coverage: {
		traditionA: number;
		traditionB: number;
		sharedCoverage: number;
	};
}

function buildDifferenceSplits(traditionA: Tradition, traditionB: Tradition, splitList: Split[]): Split[] {
	const historyA = getTraditionSplitHistory(traditionA, splitList, { includeInherited: true });
	const historyB = getTraditionSplitHistory(traditionB, splitList, { includeInherited: true });
	const differences: Split[] = [];

	for (let index = 0; index < historyA.length; index += 1) {
		const aDecision = historyA[index];
		const bDecision = historyB[index];
		const bothEncountered = aDecision.encountered && bDecision.encountered;
		const sameDecision = bothEncountered && aDecision.resultingPathId === bDecision.resultingPathId;

		if (!sameDecision && (aDecision.encountered || bDecision.encountered)) {
			differences.push(aDecision.split);
		}
	}

	return differences;
}

function relationPriority(relation: DoctrineTopicRelation): number {
	switch (relation) {
		case 'different':
			return 0;
		case 'near':
			return 1;
		case 'shared':
			return 2;
		default:
			return 3;
	}
}

export function buildDoctrineComparisonModel(
	reference: DoctrineReference | null,
	traditionA: Tradition | null,
	traditionB: Tradition | null,
	splitList: Split[],
	geographyLens: GeographyLensId
): DoctrineComparisonModel | null {
	if (!reference || !traditionA || !traditionB) return null;

	const profileMap = new Map(reference.authority_profiles.map((profile) => [profile.id, profile]));
	const sourceMap = new Map(reference.sources.map((source) => [source.id, source]));
	const contextMap = new Map(
		(reference.tradition_contexts ?? []).map((context) => [context.tradition_id, context])
	);
	const differenceSplits = buildDifferenceSplits(traditionA, traditionB, splitList);
	const regionalBiasApplied = geographyLens !== 'all';
	const regionalMovements = reference.regional_movements.filter((movement) => {
		const matchesLens = regionalBiasApplied ? movement.region_id === geographyLens : true;
		const matchesTraditions =
			movement.tradition_ids.length === 0 ||
			movement.tradition_ids.includes(traditionA.id) ||
			movement.tradition_ids.includes(traditionB.id);
		return matchesLens && matchesTraditions;
	});

	const topicRows = reference.topics
		.filter(isDoctrineTopicActive)
		.map((topic) => {
			const positionA = topic.positions.find((position) => position.tradition_id === traditionA.id) ?? null;
			const positionB = topic.positions.find((position) => position.tradition_id === traditionB.id) ?? null;
			const summaryA = positionA
				? {
						position: positionA,
						authorityProfile: profileMap.get(positionA.authority_profile_id) ?? null,
						basisSources: positionA.basis_source_ids
							.map((id) => sourceMap.get(id))
							.filter(Boolean) as DoctrineSource[],
						crossSources: positionA.cross_source_ids
							.map((id) => sourceMap.get(id))
							.filter(Boolean) as DoctrineSource[],
						families: positionA.family_ids
							.map((id) => topic.viewpoint_families.find((family) => family.id === id))
							.filter(Boolean) as DoctrineViewpointFamily[]
				  }
				: null;
			const summaryB = positionB
				? {
						position: positionB,
						authorityProfile: profileMap.get(positionB.authority_profile_id) ?? null,
						basisSources: positionB.basis_source_ids
							.map((id) => sourceMap.get(id))
							.filter(Boolean) as DoctrineSource[],
						crossSources: positionB.cross_source_ids
							.map((id) => sourceMap.get(id))
							.filter(Boolean) as DoctrineSource[],
						families: positionB.family_ids
							.map((id) => topic.viewpoint_families.find((family) => family.id === id))
							.filter(Boolean) as DoctrineViewpointFamily[]
				  }
				: null;

			const sharedFamilies = topic.viewpoint_families.filter(
				(family) =>
					Boolean(summaryA?.families.some((entry) => entry.id === family.id)) &&
					Boolean(summaryB?.families.some((entry) => entry.id === family.id))
			);
			const aOnlyFamilies = summaryA
				? summaryA.families.filter(
						(family) => !summaryB?.families.some((entry) => entry.id === family.id)
				  )
				: [];
			const bOnlyFamilies = summaryB
				? summaryB.families.filter(
						(family) => !summaryA?.families.some((entry) => entry.id === family.id)
				  )
				: [];
			const nearAgreements = topic.near_agreements.filter((note) => {
				const mentionsA = positionA ? note.position_ids.includes(positionA.id) : false;
				const mentionsB = positionB ? note.position_ids.includes(positionB.id) : false;
				return mentionsA || mentionsB;
			});
			const evidenceSplits = differenceSplits.filter((split) =>
				split.topics?.includes(topic.cluster as SplitDoctrineTopic)
			);
			const relatedMovements = regionalMovements.filter((movement) => movement.topic_ids.includes(topic.id));

			let relation: DoctrineTopicRelation = 'missing';
			if (summaryA && summaryB) {
				const sameFamilies =
					summaryA.families.length === summaryB.families.length &&
					summaryA.families.every((family) => summaryB.families.some((entry) => entry.id === family.id));
				if (sameFamilies) {
					relation = 'shared';
				} else if (sharedFamilies.length > 0 || nearAgreements.length > 0) {
					relation = 'near';
				} else {
					relation = 'different';
				}
			}

			return {
				topic,
				relation,
				traditionA: summaryA,
				traditionB: summaryB,
				sharedFamilies,
				aOnlyFamilies,
				bOnlyFamilies,
				nearAgreements,
				evidenceSplits,
				evidenceCount: evidenceSplits.length,
				regionalMovements: relatedMovements,
				regionalBoost: regionalBiasApplied ? relatedMovements.length : 0
			} satisfies DoctrineTopicComparisonRow;
		})
		.sort((a, b) => {
			if (b.regionalBoost !== a.regionalBoost) return b.regionalBoost - a.regionalBoost;
			if (relationPriority(a.relation) !== relationPriority(b.relation)) {
				return relationPriority(a.relation) - relationPriority(b.relation);
			}
			if (b.evidenceCount !== a.evidenceCount) return b.evidenceCount - a.evidenceCount;
			return a.topic.title.localeCompare(b.topic.title);
		});

	const relationCounts: Record<DoctrineTopicRelation, number> = {
		shared: 0,
		near: 0,
		different: 0,
		missing: 0
	};

	for (const row of topicRows) {
		relationCounts[row.relation] += 1;
	}

	return {
		traditionA,
		traditionB,
		traditionContextA: contextMap.get(traditionA.id) ?? null,
		traditionContextB: contextMap.get(traditionB.id) ?? null,
		topicRows,
		regionalMovements,
		differenceSplits,
		regionalBiasApplied,
		geographyLens,
		relationCounts,
		coverage: {
			traditionA: topicRows.filter((row) => Boolean(row.traditionA)).length,
			traditionB: topicRows.filter((row) => Boolean(row.traditionB)).length,
			sharedCoverage: topicRows.filter((row) => Boolean(row.traditionA && row.traditionB)).length
		}
	};
}
