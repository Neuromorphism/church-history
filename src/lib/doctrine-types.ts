export type DoctrinePositionStatus =
	| 'official'
	| 'confessional'
	| 'common-consensus'
	| 'contested'
	| 'unclear';

export interface DoctrineAtlasManifest {
	id: string;
	version: string;
	title: string;
	description: string;
}

export interface DoctrineAuthoritySourcePreference {
	type: string;
	weight: 'primary' | 'secondary' | 'informative';
	notes?: string;
}

export interface DoctrineAuthorityProfile {
	id: string;
	tradition_id: string;
	name: string;
	summary: string;
	primary_norm: string;
	cross_over_policy: string;
	official_status_ladder: string[];
	primary_source_order: string[];
	source_preferences: DoctrineAuthoritySourcePreference[];
}

export interface DoctrineSource {
	id: string;
	title: string;
	tradition_id?: string;
	type: string;
	authority_level: string;
	url: string;
	citation_hint?: string;
	notes?: string;
}

export type DoctrineTopicState = 'active' | 'draft';

export interface DoctrineTopic {
	id: string;
	title: string;
	cluster: string;
	priority_band: string;
	state?: DoctrineTopicState;
	core_question: string;
	why_it_matters: string;
	dominant_viewpoint_family_ids: string[];
	heated_near_agreement_ids: string[];
	brief_markdown: string;
}

export interface DoctrineViewpointFamily {
	id: string;
	topic_id: string;
	label: string;
	summary: string;
	covers_most_responses: boolean;
}

export interface DoctrineInternalNuance {
	label: string;
	summary: string;
}

export interface DoctrinePosition {
	id: string;
	topic_id: string;
	tradition_id: string;
	authority_profile_id: string;
	status: DoctrinePositionStatus;
	family_ids: string[];
	basis_source_ids: string[];
	cross_source_ids: string[];
	short_summary: string;
	medium_summary: string;
	body_markdown: string;
	internal_nuances: DoctrineInternalNuance[];
	hot_nuance_ids: string[];
}

export interface DoctrineNearAgreement {
	id: string;
	topic_id: string;
	title: string;
	summary: string;
	position_ids: string[];
	body_markdown: string;
}

export interface DoctrineRegionalMovement {
	id: string;
	region_id: string;
	title: string;
	summary: string;
	tradition_ids: string[];
	topic_ids: string[];
	source_ids: string[];
	body_markdown: string;
}

export interface DoctrineTraditionGeoWeight {
	region_id: string;
	weight: number;
	note?: string;
}

export interface DoctrineTraditionContext {
	id: string;
	tradition_id: string;
	origin_label: string;
	origin_region_id: string;
	origin_note: string;
	continuity_label: string;
	continuity_strength: number;
	institution_type: string;
	worship_style: string;
	descriptor_tags: string[];
	geography_weights: DoctrineTraditionGeoWeight[];
}

export interface DoctrineTopicBundle extends DoctrineTopic {
	viewpoint_families: DoctrineViewpointFamily[];
	positions: DoctrinePosition[];
	near_agreements: DoctrineNearAgreement[];
}

export interface DoctrineReference {
	manifest: DoctrineAtlasManifest;
	generated_at: string;
	authority_profiles: DoctrineAuthorityProfile[];
	sources: DoctrineSource[];
	topics: DoctrineTopicBundle[];
	regional_movements: DoctrineRegionalMovement[];
	tradition_contexts: DoctrineTraditionContext[];
}

export function isDoctrineTopicActive(topic: Pick<DoctrineTopic, 'state'>): boolean {
	return topic.state !== 'draft';
}
