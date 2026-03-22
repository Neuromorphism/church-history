import type { ChurchEvent, Split, Tradition } from './types';

export interface ChurchData {
	events: ChurchEvent[];
	splits: Split[];
	traditions: Tradition[];
}

export async function loadChurchData(): Promise<ChurchData> {
	const response = await fetch('/church-history.json');
	const data = await response.json();
	return {
		events: (data.events ?? []) as ChurchEvent[],
		splits: (data.splits ?? []) as Split[],
		traditions: (data.traditions ?? []) as Tradition[]
	};
}

// Keep backward compat
export async function loadEvents(): Promise<ChurchEvent[]> {
	const data = await loadChurchData();
	return data.events;
}
