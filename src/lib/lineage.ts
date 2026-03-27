import type { Split, Tradition } from './types';

export interface LineageDecisionOptions {
	includeInherited?: boolean;
}

export interface TraditionSplitDecision {
	split: Split;
	encountered: boolean;
	priorPathId: string | null;
	resultingPathId: string | null;
	resultingPathLabel: string | null;
	decisionText: string | null;
	inherited: boolean;
}

export function buildPathLabelMap(splitList: Split[]): Map<string, string> {
	const map = new Map<string, string>([['root', 'Undivided Church']]);
	for (const split of splitList) {
		for (const path of split.paths) {
			map.set(path.id, path.label);
		}
	}
	return map;
}

export function getSortedSplits(splitList: Split[]): Split[] {
	return [...splitList].sort((a, b) => a.year - b.year);
}

export function resolvePathBeforeSplit(
	tradition: Tradition,
	split: Split,
	sortedSplits: Split[],
	options: LineageDecisionOptions = {}
): string | null {
	if (!options.includeInherited && tradition.start_year > split.year) return null;

	let currentPath = 'root';
	for (const priorSplit of sortedSplits) {
		if (priorSplit.year >= split.year) break;
		if (currentPath !== priorSplit.parent) continue;

		const choice = tradition.choices.find((entry) => entry.split === priorSplit.id)?.path;
		currentPath = choice ?? priorSplit.paths[0]?.id ?? currentPath;
	}

	return currentPath;
}

export function getTraditionDecisionAtSplit(
	tradition: Tradition,
	split: Split,
	sortedSplits: Split[],
	options: LineageDecisionOptions = {}
): TraditionSplitDecision {
	const priorPathId = resolvePathBeforeSplit(tradition, split, sortedSplits, options);

	if (priorPathId !== split.parent) {
		return {
			split,
			encountered: false,
			priorPathId,
			resultingPathId: null,
			resultingPathLabel: null,
			decisionText: null,
			inherited: false
		};
	}

	const explicitChoice = tradition.choices.find((entry) => entry.split === split.id)?.path;
	const resultingPathId = explicitChoice ?? split.paths[0]?.id ?? null;
	const path = split.paths.find((entry) => entry.id === resultingPathId);

	return {
		split,
		encountered: true,
		priorPathId,
		resultingPathId,
		resultingPathLabel: path?.label ?? resultingPathId,
		decisionText: path?.decision ?? null,
		inherited: Boolean(options.includeInherited && tradition.start_year > split.year)
	};
}

export function getTraditionSplitHistory(
	tradition: Tradition,
	splitList: Split[],
	options: LineageDecisionOptions = {}
): TraditionSplitDecision[] {
	const sortedSplits = getSortedSplits(splitList);
	return sortedSplits.map((split) => getTraditionDecisionAtSplit(tradition, split, sortedSplits, options));
}

export function resolveTraditionPathAtYear(
	tradition: Tradition,
	year: number,
	splitList: Split[],
	options: LineageDecisionOptions = {}
): string | null {
	if (!options.includeInherited && tradition.start_year > year) return null;

	const sortedSplits = getSortedSplits(splitList);
	let currentPath = 'root';

	for (const split of sortedSplits) {
		if (split.year > year) break;
		if (currentPath !== split.parent) continue;

		const choice = tradition.choices.find((entry) => entry.split === split.id)?.path;
		currentPath = choice ?? split.paths[0]?.id ?? currentPath;
	}

	return currentPath;
}
