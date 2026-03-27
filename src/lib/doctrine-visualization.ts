import type {
	DoctrineComparisonModel,
	DoctrinePositionSummary,
	DoctrineTopicComparisonRow,
	DoctrineTopicRelation
} from '$lib/doctrine-compare';
import type { DoctrineTraditionContext, DoctrineViewpointFamily } from '$lib/doctrine-types';
import type { GeographyLensId, Tradition } from '$lib/types';

type TraditionSide = 'a' | 'b';

export interface DoctrineTopicSubVector {
	id: string;
	label: string;
	value: number;
	detail: string;
}

export interface DoctrineTopicClusterFamily {
	id: string;
	label: string;
	summary: string;
	isDominant: boolean;
}

export interface DoctrineTopicClusterSide {
	side: TraditionSide;
	traditionId: string;
	shortName: string;
	color: string;
	status: string | null;
	summary: string;
	familyIds: string[];
	familyLabels: string[];
	subVectors: DoctrineTopicSubVector[];
	hasPosition: boolean;
}

export interface DoctrineTopicCluster {
	id: string;
	title: string;
	cluster: string;
	relation: DoctrineTopicRelation;
	families: DoctrineTopicClusterFamily[];
	sides: DoctrineTopicClusterSide[];
	splitEchoCount: number;
	regionalSignalCount: number;
	nearAgreementCount: number;
}

export interface DoctrineClusterGroup {
	id: string;
	label: string;
	topicIds: string[];
	intensity: number;
}

export interface DoctrineTensorAxis {
	id: string;
	label: string;
	value: number;
	detail: string;
}

export interface DoctrineTensorTopic {
	id: string;
	title: string;
	cluster: string;
	relation: DoctrineTopicRelation;
	familyLabels: string[];
	summary: string;
	status: string | null;
	subVectors: DoctrineTopicSubVector[];
}

export interface DoctrineTraditionTensorProfile {
	traditionId: string;
	shortName: string;
	color: string;
	originLabel: string;
	originNote: string;
	institutionType: string;
	worshipStyle: string;
	descriptorTags: string[];
	axes: DoctrineTensorAxis[];
	topics: DoctrineTensorTopic[];
}

export interface DoctrineSemanticModel {
	topicClusters: DoctrineTopicCluster[];
	clusterGroups: DoctrineClusterGroup[];
	traditionProfiles: {
		a: DoctrineTraditionTensorProfile;
		b: DoctrineTraditionTensorProfile;
	};
	geographyLens: GeographyLensId;
	regionalBiasApplied: boolean;
}

function clamp(value: number, min = 0, max = 1): number {
	return Math.min(max, Math.max(min, value));
}

function average(values: number[]): number {
	if (!values.length) return 0;
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function statusScore(status: string): number {
	switch (status) {
		case 'official':
			return 1;
		case 'confessional':
			return 0.86;
		case 'common-consensus':
			return 0.74;
		case 'contested':
			return 0.58;
		default:
			return 0.36;
	}
}

function familyAverage(families: DoctrineViewpointFamily[], weights: Record<string, number>, fallback: number): number {
	if (!families.length) return fallback;
	return average(families.map((family) => weights[family.id] ?? fallback));
}

function authorityProfileWeight(summary: DoctrinePositionSummary | null): number {
	if (!summary?.authorityProfile) return 0.32;
	const orderScore = clamp(summary.authorityProfile.primary_source_order.length / 5, 0.18, 1);
	const preferenceScore = clamp(summary.authorityProfile.source_preferences.length / 5, 0.16, 1);
	return clamp(average([orderScore, preferenceScore]));
}

function familyLabels(summary: DoctrinePositionSummary | null): string[] {
	return summary?.families.map((family) => family.label) ?? [];
}

function buildTopicSubVectors(
	row: DoctrineTopicComparisonRow,
	summary: DoctrinePositionSummary | null
): DoctrineTopicSubVector[] {
	if (!summary) {
		return [
			{
				id: 'missing',
				label: 'Coverage',
				value: 0,
				detail: 'No compiled doctrine brief is available yet for this topic.'
			}
		];
	}

	const authorityWeights: Record<string, number> = {
		'sola-scriptura': 0.38,
		'scripture-primitivist-restoration': 0.44,
		'scripture-spirit-discernment': 0.52,
		'scripture-remnant-prophetic': 0.58,
		'scripture-with-historic-formularies': 0.64,
		'scripture-holy-tradition-conciliar': 0.8,
		'scripture-tradition-magisterium': 0.96
	};
	const ritualWeights: Record<string, number> = {
		memorialist: 0.28,
		'ordinance-with-spiritual-encounter': 0.42,
		'non-observance-spiritual-communion': 0.08,
		'spiritual-real-presence': 0.62,
		'corporeal-real-presence': 0.82,
		'sacramental-mystery-real-presence': 0.88,
		transubstantiation: 1,
		'congregational-free-church': 0.34,
		'restoration-elder-led': 0.38,
		'discerned-meeting': 0.14,
		'apostolic-networked': 0.44,
		'presbyterial-connectional': 0.48,
		'connexional-conference': 0.56,
		'episcopal-communion': 0.74,
		'synodal-patriarchal': 0.82,
		'episcopal-magisterial': 0.96
	};
	const institutionalWeights: Record<string, number> = {
		'sola-scriptura': 0.32,
		'scripture-primitivist-restoration': 0.36,
		'scripture-spirit-discernment': 0.48,
		'scripture-remnant-prophetic': 0.58,
		'scripture-with-historic-formularies': 0.56,
		'scripture-holy-tradition-conciliar': 0.8,
		'scripture-tradition-magisterium': 0.92,
		memorialist: 0.28,
		'ordinance-with-spiritual-encounter': 0.36,
		'non-observance-spiritual-communion': 0.16,
		'spiritual-real-presence': 0.54,
		'corporeal-real-presence': 0.72,
		'sacramental-mystery-real-presence': 0.8,
		transubstantiation: 0.94,
		'congregational-free-church': 0.3,
		'restoration-elder-led': 0.4,
		'discerned-meeting': 0.22,
		'apostolic-networked': 0.46,
		'presbyterial-connectional': 0.52,
		'connexional-conference': 0.56,
		'episcopal-communion': 0.72,
		'synodal-patriarchal': 0.84,
		'episcopal-magisterial': 0.98
	};

	const doctrinalDefinition = statusScore(summary.position.status);
	const subDoctrinalDensity = clamp(
		0.2 +
			summary.families.length * 0.18 +
			summary.position.internal_nuances.length * 0.12 +
			summary.crossSources.length * 0.05
	);
	const practiceEmbodiment = clamp(
		0.18 +
			summary.basisSources.length * 0.15 +
			familyAverage(summary.families, ritualWeights, 0.45) * 0.52 +
			(row.topic.id === 'eucharist' || row.topic.id === 'church-order' ? 0.08 : 0)
	);
	const institutionalForm = clamp(
		0.12 +
			familyAverage(summary.families, institutionalWeights, 0.44) * 0.56 +
			authorityProfileWeight(summary) * 0.24
	);
	const interpretiveCenter = clamp(
		0.16 +
			familyAverage(summary.families, authorityWeights, 0.46) * 0.58 +
			authorityProfileWeight(summary) * 0.18
	);
	const plurality = clamp(
		(summary.families.length - 1) * 0.28 +
			summary.position.internal_nuances.length * 0.18 +
			(summary.position.status === 'contested' ? 0.16 : 0)
	);

	return [
		{
			id: 'definition',
			label: 'Definition',
			value: doctrinalDefinition,
			detail: `${summary.position.status} formulation strength from the compiled atlas`
		},
		{
			id: 'sub-doctrine',
			label: 'Sub-Doctrine',
			value: subDoctrinalDensity,
			detail: `${summary.families.length} family signal(s), ${summary.position.internal_nuances.length} internal nuance note(s)`
		},
		{
			id: 'practice',
			label: 'Practice',
			value: practiceEmbodiment,
			detail: `${summary.basisSources.length} basis source(s) anchoring how the doctrine is lived or enacted`
		},
		{
			id: 'institution',
			label: 'Institution',
			value: institutionalForm,
			detail: `${summary.authorityProfile?.name ?? 'Compiled'} authority structure shaping doctrinal embodiment`
		},
		{
			id: 'interpretive-center',
			label: 'Interpretive Center',
			value: interpretiveCenter,
			detail: `How centrally this topic is held inside the tradition's authority grammar`
		},
		{
			id: 'plurality',
			label: 'Plurality',
			value: plurality,
			detail: `How much internal breadth or contestation the compiled brief captures`
		}
	];
}

function detailFromContext(
	tradition: Tradition,
	context: DoctrineTraditionContext | null
): Pick<DoctrineTraditionTensorProfile, 'originLabel' | 'originNote' | 'institutionType' | 'worshipStyle' | 'descriptorTags'> {
	return {
		originLabel: context?.origin_label ?? `${tradition.short_name} lineage`,
		originNote: context?.origin_note ?? tradition.description,
		institutionType: context?.institution_type ?? 'Compiled from doctrine positions and lineage history',
		worshipStyle: context?.worship_style ?? 'Derived from doctrine and tradition metadata',
		descriptorTags: context?.descriptor_tags ?? []
	};
}

function geographicStrength(context: DoctrineTraditionContext | null, lens: GeographyLensId): number {
	if (!context?.geography_weights?.length) return lens === 'all' ? 0.48 : 0.35;

	if (lens === 'all') {
		const strongest = [...context.geography_weights]
			.map((entry) => entry.weight)
			.sort((a, b) => b - a)
			.slice(0, 3);
		return clamp(average(strongest));
	}

	return context.geography_weights.find((entry) => entry.region_id === lens)?.weight ?? 0.24;
}

function geographicDetail(context: DoctrineTraditionContext | null, lens: GeographyLensId): string {
	if (!context?.geography_weights?.length) {
		return lens === 'all'
			? 'No explicit regional weighting is compiled yet; this view falls back to neutral geography.'
			: 'No explicit regional weighting is compiled yet for this tradition.';
	}

	if (lens === 'all') {
		const strongest = [...context.geography_weights]
			.sort((a, b) => b.weight - a.weight)
			.slice(0, 3)
			.map((entry) => entry.region_id.replace('-', ' '))
			.join(' · ');
		return `Bias is off; strongest compiled regional resonances: ${strongest}`;
	}

	const match = context.geography_weights.find((entry) => entry.region_id === lens);
	return match?.note ?? `Compiled regional resonance for ${lens.replace('-', ' ')}`;
}

function buildTensorAxes(
	model: DoctrineComparisonModel,
	tradition: Tradition,
	context: DoctrineTraditionContext | null,
	side: TraditionSide,
	topicRows: DoctrineTopicComparisonRow[]
): DoctrineTensorAxis[] {
	const summaries = topicRows
		.map((row) => (side === 'a' ? row.traditionA : row.traditionB))
		.filter((summary): summary is DoctrinePositionSummary => Boolean(summary));
	const topicVectors = topicRows.map((row) =>
		buildTopicSubVectors(row, side === 'a' ? row.traditionA : row.traditionB)
	);
	const valuesById = (id: string): number[] =>
		topicVectors.flatMap((vectors) => vectors.filter((vector) => vector.id === id).map((vector) => vector.value));
	const historicalDepth = clamp((2026 - tradition.start_year) / 2000, 0.12, 1);
	const splitAccumulation = clamp(tradition.choices.length / 7, 0.12, 1);

	return [
		{
			id: 'major-doctrine',
			label: 'Major Doctrine',
			value: average(valuesById('definition')),
			detail: 'How formally and explicitly the compiled briefs define the major doctrines currently in the atlas'
		},
		{
			id: 'sub-doctrine',
			label: 'Sub-Doctrine Depth',
			value: average(valuesById('sub-doctrine')),
			detail: 'How much family-level and nuance-level structure is attached to those major doctrines'
		},
		{
			id: 'practice-ritual',
			label: 'Practice / Ritual',
			value: average(valuesById('practice')),
			detail: 'How strongly doctrine is embodied in worship, discipline, or church practice'
		},
		{
			id: 'institutional-form',
			label: 'Institutional Form',
			value: average(valuesById('institution')),
			detail: context?.institution_type ?? 'The compiled doctrine grammar of governance and authority'
		},
		{
			id: 'interpretive-center',
			label: 'Interpretive Center',
			value: average(valuesById('interpretive-center')),
			detail: summaries.length
				? `${summaries.length} compiled topic position(s) inform this authority-center estimate`
				: 'No compiled positions yet'
		},
		{
			id: 'geography',
			label: model.regionalBiasApplied ? 'Geographic Resonance' : 'Geographic Spread',
			value: geographicStrength(context, model.geographyLens),
			detail: geographicDetail(context, model.geographyLens)
		},
		{
			id: 'historical-depth',
			label: 'Historical Depth',
			value: historicalDepth,
			detail: `${tradition.short_name} begins around ${tradition.start_year}`
		},
		{
			id: 'origin-continuity',
			label: 'Origin Continuity',
			value: context?.continuity_strength ?? clamp(historicalDepth * 0.8),
			detail:
				context?.continuity_label ??
				'Fallback continuity estimate derived from lineage age and doctrinal continuity'
		},
		{
			id: 'split-accumulation',
			label: 'Split Accumulation',
			value: splitAccumulation,
			detail: `${tradition.choices.length} major split-choice(s) currently define this top-level lineage path`
		},
		{
			id: 'internal-plurality',
			label: 'Internal Plurality',
			value: average(valuesById('plurality')),
			detail: 'How much acknowledged internal variation or nuance the current briefs preserve'
		}
	];
}

function buildTraditionProfile(
	model: DoctrineComparisonModel,
	tradition: Tradition,
	context: DoctrineTraditionContext | null,
	side: TraditionSide
): DoctrineTraditionTensorProfile {
	const topics = model.topicRows.map((row) => {
		const summary = side === 'a' ? row.traditionA : row.traditionB;
		return {
			id: row.topic.id,
			title: row.topic.title,
			cluster: row.topic.cluster,
			relation: row.relation,
			familyLabels: familyLabels(summary),
			summary: summary?.position.medium_summary ?? 'No compiled doctrine brief yet.',
			status: summary?.position.status ?? null,
			subVectors: buildTopicSubVectors(row, summary)
		} satisfies DoctrineTensorTopic;
	});

	return {
		traditionId: tradition.id,
		shortName: tradition.short_name,
		color: tradition.color,
		...detailFromContext(tradition, context),
		axes: buildTensorAxes(model, tradition, context, side, model.topicRows),
		topics
	};
}

function buildTopicClusterSide(
	row: DoctrineTopicComparisonRow,
	tradition: Tradition,
	summary: DoctrinePositionSummary | null,
	side: TraditionSide
): DoctrineTopicClusterSide {
	return {
		side,
		traditionId: tradition.id,
		shortName: tradition.short_name,
		color: tradition.color,
		status: summary?.position.status ?? null,
		summary: summary?.position.medium_summary ?? 'No compiled doctrine brief yet for this topic.',
		familyIds: summary?.families.map((family) => family.id) ?? [],
		familyLabels: familyLabels(summary),
		subVectors: buildTopicSubVectors(row, summary),
		hasPosition: Boolean(summary)
	};
}

export function buildDoctrineSemanticModel(model: DoctrineComparisonModel): DoctrineSemanticModel {
	const topicClusters = model.topicRows.map((row) => ({
		id: row.topic.id,
		title: row.topic.title,
		cluster: row.topic.cluster,
		relation: row.relation,
		families: row.topic.viewpoint_families.map((family) => ({
			id: family.id,
			label: family.label,
			summary: family.summary,
			isDominant: row.topic.dominant_viewpoint_family_ids.includes(family.id)
		})),
		sides: [
			buildTopicClusterSide(row, model.traditionA, row.traditionA, 'a'),
			buildTopicClusterSide(row, model.traditionB, row.traditionB, 'b')
		],
		splitEchoCount: row.evidenceCount,
		regionalSignalCount: row.regionalMovements.length,
		nearAgreementCount: row.nearAgreements.length
	})) satisfies DoctrineTopicCluster[];

	const clusterGroups = Array.from(new Set(topicClusters.map((topic) => topic.cluster))).map((clusterId) => {
		const topics = topicClusters.filter((topic) => topic.cluster === clusterId);
		return {
			id: clusterId,
			label: clusterId.replace(/-/g, ' '),
			topicIds: topics.map((topic) => topic.id),
			intensity: clamp(
				average(
					topics.map((topic) => {
						const relationWeight =
							topic.relation === 'different' ? 1 : topic.relation === 'near' ? 0.72 : 0.4;
						return clamp(
							relationWeight +
								topic.splitEchoCount * 0.08 +
								topic.nearAgreementCount * 0.06 +
								(model.regionalBiasApplied ? topic.regionalSignalCount * 0.04 : 0)
						);
					})
				)
			)
		} satisfies DoctrineClusterGroup;
	});

	return {
		topicClusters,
		clusterGroups,
		traditionProfiles: {
			a: buildTraditionProfile(model, model.traditionA, model.traditionContextA, 'a'),
			b: buildTraditionProfile(model, model.traditionB, model.traditionContextB, 'b')
		},
		geographyLens: model.geographyLens,
		regionalBiasApplied: model.regionalBiasApplied
	};
}
