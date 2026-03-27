export interface EventPerspectives {
	neutral?: string;
	protestant?: string;
	catholic?: string;
	orthodox?: string;
}

export type DoctrineTopic =
	| 'authority'
	| 'christology'
	| 'creed'
	| 'salvation'
	| 'sacraments'
	| 'ecclesiology'
	| 'church-state'
	| 'ethics'
	| 'worship'
	| 'spiritual-gifts'
	| 'eschatology';

export type DeveloperVisualizationType = 'timeline' | 'cluster' | 'matrix' | 'topology';

export type DeveloperVisualizationStyle =
	| 'lineage-lines'
	| 'population-stream'
	| 'minard-atlas'
	| 'illuminated-manuscript'
	| 'constellation-map';

export type DeveloperClusterVisualizationStyle =
	| 'lineage-clusters'
	| 'doctrine-similarity'
	| 'emergence-waves';

export type DeveloperMatrixVisualizationStyle = 'split-matrix' | 'topic-matrix';

export type DeveloperTopologyVisualizationStyle = 'split-web' | 'topic-web';

export type DeveloperBeliefVisualizationStyle =
	| 'doctrine-matrix'
	| 'decision-braid'
	| 'tradition-dossiers'
	| 'doctrine-clusters'
	| 'tradition-tensor';

export type DeveloperLabelDensity = 'sparse' | 'balanced' | 'dense';

export type DeveloperSplitEmphasis = 'structural' | 'topic-first' | 'dramatic';

export type GeographyLensId =
	| 'all'
	| 'united-states'
	| 'latin-america'
	| 'europe'
	| 'middle-east'
	| 'africa'
	| 'india'
	| 'korea'
	| 'east-asia'
	| 'oceania';

export interface ChurchEvent {
	id: string;
	year: number;
	year_end?: number;
	title: string;
	summary: string;
	description: string;
	era: Era;
	category: Category;
	importance: 1 | 2 | 3 | 4 | 5;
	location: string;
	region: string;
	perspectives?: EventPerspectives;
	related?: string[];
	tags?: string[];
	figures?: string[];
	stream_path?: string;
	stream_traditions?: string[];
	annotation_side?: 'top' | 'bottom';
}

// Split/branch point types
export interface SplitPath {
	id: string;
	label: string;
	decision?: string;
}

export interface Split {
	id: string;
	year: number;
	title: string;
	description: string;
	context?: string;
	issue?: string;
	topics?: DoctrineTopic[];
	parent: string; // path ID this split subdivides, or "root"
	paths: SplitPath[];
}

export interface TraditionChoice {
	split: string; // split ID
	path: string; // path ID chosen at that split
}

export interface Tradition {
	id: string;
	name: string;
	short_name: string;
	color: string;
	start_year: number;
	description: string;
	choices: TraditionChoice[];
}

export type DetailTraditionKind =
	| 'jurisdiction'
	| 'denomination'
	| 'movement'
	| 'rite'
	| 'order'
	| 'network'
	| 'province'
	| 'church';

export interface DetailTradition {
	id: string;
	name: string;
	short_name: string;
	parent_tradition_id: string;
	start_year: number;
	end_year?: number;
	kind: DetailTraditionKind;
	description: string;
	origin_story: string;
	doctrinal_difference: 'none' | 'minor' | 'meaningful';
	doctrinal_difference_note: string;
	aliases?: string[];
	regions?: string[];
}

// Stream segment for visualization
export interface StreamSegment {
	traditions: string[]; // tradition IDs in this segment
	pathId: string; // the path ID (or "root")
	startYear: number;
	endYear: number;
	splitId?: string; // the split that created this segment
}

export type Era =
	| 'apostolic'
	| 'ante-nicene'
	| 'nicene'
	| 'early-medieval'
	| 'high-medieval'
	| 'late-medieval'
	| 'reformation'
	| 'post-reformation'
	| 'modern'
	| 'contemporary';

export type Category =
	| 'theology'
	| 'councils'
	| 'schisms'
	| 'missions'
	| 'persecution'
	| 'politics'
	| 'culture'
	| 'figures'
	| 'movements'
	| 'scripture';

export type Perspective = 'neutral' | 'protestant' | 'catholic' | 'orthodox';

export const ERA_INFO: Record<Era, { label: string; start: number; end: number; color: string }> = {
	apostolic: { label: 'Apostolic Era', start: 30, end: 100, color: '#8B4513' },
	'ante-nicene': { label: 'Ante-Nicene Period', start: 100, end: 325, color: '#CD853F' },
	nicene: { label: 'Nicene & Post-Nicene', start: 325, end: 476, color: '#DAA520' },
	'early-medieval': { label: 'Early Medieval', start: 476, end: 1054, color: '#2E8B57' },
	'high-medieval': { label: 'High Medieval', start: 1054, end: 1300, color: '#4682B4' },
	'late-medieval': { label: 'Late Medieval', start: 1300, end: 1500, color: '#6A5ACD' },
	reformation: { label: 'Reformation', start: 1500, end: 1648, color: '#DC143C' },
	'post-reformation': { label: 'Post-Reformation', start: 1648, end: 1800, color: '#FF8C00' },
	modern: { label: 'Modern Era', start: 1800, end: 1950, color: '#20B2AA' },
	contemporary: { label: 'Contemporary', start: 1950, end: 2025, color: '#9370DB' }
};

export const CATEGORY_INFO: Record<Category, { label: string; icon: string; color: string }> = {
	theology: { label: 'Theology', icon: '📖', color: '#8B4513' },
	councils: { label: 'Councils', icon: '🏛️', color: '#DAA520' },
	schisms: { label: 'Schisms', icon: '⚡', color: '#DC143C' },
	missions: { label: 'Missions', icon: '🌍', color: '#2E8B57' },
	persecution: { label: 'Persecution', icon: '✝️', color: '#800000' },
	politics: { label: 'Church & State', icon: '👑', color: '#4682B4' },
	culture: { label: 'Culture', icon: '🎨', color: '#FF8C00' },
	figures: { label: 'Key Figures', icon: '👤', color: '#6A5ACD' },
	movements: { label: 'Movements', icon: '🔥', color: '#FF4500' },
	scripture: { label: 'Scripture', icon: '📜', color: '#8B6914' }
};

export const PERSPECTIVE_INFO: Record<Perspective, { label: string; color: string }> = {
	neutral: { label: 'Academic/Neutral', color: '#555' },
	protestant: { label: 'Protestant', color: '#2563eb' },
	catholic: { label: 'Catholic', color: '#dc2626' },
	orthodox: { label: 'Orthodox', color: '#d97706' }
};

export const DOCTRINE_TOPIC_INFO: Record<DoctrineTopic, { label: string; color: string }> = {
	authority: { label: 'Authority', color: '#c08457' },
	christology: { label: 'Christology', color: '#d4a373' },
	creed: { label: 'Creed', color: '#d97706' },
	salvation: { label: 'Salvation', color: '#dc2626' },
	sacraments: { label: 'Sacraments', color: '#2563eb' },
	ecclesiology: { label: 'Ecclesiology', color: '#0f766e' },
	'church-state': { label: 'Church & State', color: '#7c3aed' },
	ethics: { label: 'Ethics', color: '#9a3412' },
	worship: { label: 'Worship', color: '#db2777' },
	'spiritual-gifts': { label: 'Spiritual Gifts', color: '#ea580c' },
	eschatology: { label: 'Eschatology', color: '#0891b2' }
};

export const DEVELOPER_VISUALIZATION_TYPE_INFO: Record<
	DeveloperVisualizationType,
	{ label: string; note: string }
> = {
	timeline: {
		label: 'Timeline',
		note: 'Storyline-first historical flow. Time stays on the main axis, and style changes only the visual grammar.'
	},
	cluster: {
		label: 'Cluster',
		note: 'Group traditions by ancestry, doctrinal similarity, or emergence wave so users can study families instead of chronology.'
	},
	matrix: {
		label: 'Matrix',
		note: 'Dense comparison surface for scanning where traditions converge, inherit, or diverge across many rows and columns at once.'
	},
	topology: {
		label: 'Topology',
		note: 'Relationship web for studying splits, topics, and traditions as a connected structure rather than a left-to-right history.'
	}
};

export const DEVELOPER_VISUALIZATION_INFO: Record<
	DeveloperVisualizationStyle,
	{ label: string; note: string }
> = {
	'lineage-lines': {
		label: 'Lineage Lines',
		note: 'The current branch-first view with direct labels and split markers.'
	},
	'population-stream': {
		label: 'Population Stream',
		note: 'Experimental width weighting by represented branch count, not historical census totals.'
	},
	'minard-atlas': {
		label: 'Minard Atlas',
		note: 'Cartographic, sepia-toned flow with an engraved statistical atlas feel.'
	},
	'illuminated-manuscript': {
		label: 'Illuminated Manuscript',
		note: 'Warmer parchment treatment with more ceremonial, gilded emphasis.'
	},
	'constellation-map': {
		label: 'Constellation Map',
		note: 'Events become more prominent, with the lineage treated like a star map of developments.'
	}
};

export const DEVELOPER_CLUSTER_VISUALIZATION_INFO: Record<
	DeveloperClusterVisualizationStyle,
	{ label: string; note: string }
> = {
	'lineage-clusters': {
		label: 'Lineage Clusters',
		note: 'Groups traditions by inherited branch family and shows how later communions sit inside older trunks.'
	},
	'doctrine-similarity': {
		label: 'Doctrine Similarity',
		note: 'Builds similarity islands from split-topic vectors, then strengthens them where compiled doctrine coverage exists.'
	},
	'emergence-waves': {
		label: 'Emergence Waves',
		note: 'Clusters traditions by when they appear and how many doctrinal fronts shaped their emergence.'
	}
};

export const DEVELOPER_MATRIX_VISUALIZATION_INFO: Record<
	DeveloperMatrixVisualizationStyle,
	{ label: string; note: string }
> = {
	'split-matrix': {
		label: 'Split Matrix',
		note: 'Rows are traditions, columns are split points, and each cell shows continuity, branch choice, or prior separation.'
	},
	'topic-matrix': {
		label: 'Topic Matrix',
		note: 'Rows are traditions, columns are major doctrine clusters, and the cells summarize accumulated doctrinal pressure and coverage.'
	}
};

export const DEVELOPER_TOPOLOGY_VISUALIZATION_INFO: Record<
	DeveloperTopologyVisualizationStyle,
	{ label: string; note: string }
> = {
	'split-web': {
		label: 'Split Web',
		note: 'A network of traditions and branch points that makes inherited split load visible without enforcing chronological distance.'
	},
	'topic-web': {
		label: 'Topic Web',
		note: 'A relation map between traditions and doctrinal topics, weighted by how strongly each topic shapes a tradition’s profile.'
	}
};

export const DEVELOPER_BELIEF_VISUALIZATION_INFO: Record<
	DeveloperBeliefVisualizationStyle,
	{ label: string; note: string }
> = {
	'doctrine-matrix': {
		label: 'Doctrine Matrix',
		note: 'Dense topic-by-tradition atlas view for scanning doctrinal alignment and friction.'
	},
	'decision-braid': {
		label: 'Decision Braid',
		note: 'Storyline-style view that treats doctrine as an accumulated sequence of branch decisions.'
	},
	'tradition-dossiers': {
		label: 'Tradition Dossiers',
		note: 'Tufte-style small multiples that compare each tradition topic-by-topic in parallel.'
	},
	'doctrine-clusters': {
		label: 'Doctrine Clusters',
		note: 'Cluster field that maps each tradition into doctrinal families and sub-doctrinal nuance vectors.'
	},
	'tradition-tensor': {
		label: 'Tradition Tensor',
		note: 'Nested tensor profile combining doctrine, practice, geography, time depth, origin, and institutional form.'
	}
};

export const DEVELOPER_LABEL_DENSITY_INFO: Record<
	DeveloperLabelDensity,
	{ label: string; note: string }
> = {
	sparse: { label: 'Sparse', note: 'Only the most important labels survive at broader zoom levels.' },
	balanced: { label: 'Balanced', note: 'Default automatic label density.' },
	dense: { label: 'Dense', note: 'Pushes more split and event labels into view for exploratory reading.' }
};

export const DEVELOPER_SPLIT_EMPHASIS_INFO: Record<
	DeveloperSplitEmphasis,
	{ label: string; note: string }
> = {
	structural: { label: 'Structural', note: 'Treat splits primarily as topology changes.' },
	'topic-first': { label: 'Topic First', note: 'Color and name splits by their doctrinal topic when available.' },
	dramatic: { label: 'Dramatic', note: 'Larger nodes and stronger labeling for narrative branch points.' }
};

export const GEOGRAPHY_LENS_INFO: Record<
	GeographyLensId,
	{
		label: string;
		shortLabel: string;
		note: string;
		accent: string;
		mapX: number;
		mapY: number;
	}
> = {
	all: {
		label: 'All Regions',
		shortLabel: 'All',
		note: 'No regional bias is applied. Geography still remains available as a clustering dimension rather than a filter.',
		accent: '#94a3b8',
		mapX: 50,
		mapY: 18
	},
	'united-states': {
		label: 'United States',
		shortLabel: 'US',
		note: 'Default lens that reflects the current dataset’s strongest North American evangelical and denominational weight.',
		accent: '#2563eb',
		mapX: 21,
		mapY: 34
	},
	'latin-america': {
		label: 'Latin America',
		shortLabel: 'LatAm',
		note: 'Elevates renewal, Catholic-Protestant interaction, and rapid charismatic growth across the Americas.',
		accent: '#ea580c',
		mapX: 27,
		mapY: 61
	},
	europe: {
		label: 'Europe',
		shortLabel: 'Europe',
		note: 'Keeps historic councils, state-church structures, and classic confessional settlements foregrounded.',
		accent: '#7c3aed',
		mapX: 49,
		mapY: 28
	},
	'middle-east': {
		label: 'Middle East',
		shortLabel: 'MENA',
		note: 'Highlights apostolic roots, ancient communions, and minority-church continuity under pressure.',
		accent: '#d97706',
		mapX: 58,
		mapY: 37
	},
	africa: {
		label: 'Africa',
		shortLabel: 'Africa',
		note: 'Pushes African-led churches, revival movements, and high-growth Pentecostal expression forward.',
		accent: '#16a34a',
		mapX: 53,
		mapY: 57
	},
	india: {
		label: 'India',
		shortLabel: 'India',
		note: 'Weights Thomas Christian inheritance, mission-era Protestantism, and local liturgical continuity.',
		accent: '#f97316',
		mapX: 69,
		mapY: 43
	},
	korea: {
		label: 'Korea',
		shortLabel: 'Korea',
		note: 'Brings Korean revival, prayer culture, and house-church or cell-church renewal into the doctrine view.',
		accent: '#db2777',
		mapX: 80,
		mapY: 33
	},
	'east-asia': {
		label: 'East Asia',
		shortLabel: 'E Asia',
		note: 'Surfaces rapidly contextualized Protestant and Catholic growth across China, Japan, Korea, and diaspora networks.',
		accent: '#0891b2',
		mapX: 77,
		mapY: 41
	},
	oceania: {
		label: 'Oceania',
		shortLabel: 'Oceania',
		note: 'Emphasizes mission inheritance, Anglican/Catholic presence, and Pacific charismatic developments.',
		accent: '#0f766e',
		mapX: 88,
		mapY: 74
	}
};
