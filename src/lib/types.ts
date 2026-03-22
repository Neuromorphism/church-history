export interface EventPerspectives {
	neutral?: string;
	protestant?: string;
	catholic?: string;
	orthodox?: string;
}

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
}

// Split/branch point types
export interface SplitPath {
	id: string;
	label: string;
}

export interface Split {
	id: string;
	year: number;
	title: string;
	description: string;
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
