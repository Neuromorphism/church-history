<script lang="ts">
	import {
		detailTraditions,
		selectedCategories,
		selectedDetailTraditionKinds,
		minImportance,
		filteredEvents,
		events,
		comparisonTraditionA,
		comparisonTraditionB,
		showDetailTraditions,
		selectedDetailTradition,
		selectedEvent,
		selectedSplit,
		selectedTradition,
		traditions,
		traditionSearchQuery
	} from '$lib/stores';
	import { CATEGORY_INFO } from '$lib/types';
	import type { Category, DetailTradition, DetailTraditionKind, Tradition } from '$lib/types';

	const categories = Object.entries(CATEGORY_INFO) as [Category, typeof CATEGORY_INFO[Category]][];
	const detailKinds: DetailTraditionKind[] = [
		'jurisdiction',
		'province',
		'rite',
		'denomination',
		'network',
		'movement',
		'church',
		'order'
	];

	function toggleCategory(cat: Category) {
		selectedCategories.update((s) => {
			const next = new Set(s);
			if (next.has(cat)) next.delete(cat);
			else next.add(cat);
			return next;
		});
	}

	function clearFilters() {
		$selectedCategories = new Set();
		$minImportance = 1;
		$selectedDetailTraditionKinds = new Set();
	}

	function clearComparison() {
		$comparisonTraditionA = null;
		$comparisonTraditionB = null;
	}

	type SearchResult =
		| { id: string; type: 'tradition'; label: string; meta: string; tradition: Tradition }
		| {
				id: string;
				type: 'detail';
				label: string;
				meta: string;
				detailTradition: DetailTradition;
				parentTradition: Tradition | null;
		  };

	function searchScore(label: string, query: string): number {
		const normalized = label.toLowerCase();
		if (normalized === query) return 0;
		if (normalized.startsWith(query)) return 1;
		if (normalized.includes(query)) return 2;
		return 3;
	}

	function selectSearchResult(result: SearchResult) {
		$selectedEvent = null;
		$selectedSplit = null;

		if (result.type === 'tradition') {
			$selectedTradition = result.tradition.id;
			$selectedDetailTradition = null;
			$traditionSearchQuery = result.label;
			return;
		}

		$selectedTradition = result.parentTradition?.id ?? result.detailTradition.parent_tradition_id;
		$selectedDetailTradition = result.detailTradition;
		$traditionSearchQuery = result.label;
	}

	function setComparison(which: 'a' | 'b', value: string) {
		if (which === 'a') {
			$comparisonTraditionA = value || null;
		} else {
			$comparisonTraditionB = value || null;
		}

		const nextA = which === 'a' ? value || null : $comparisonTraditionA;
		const nextB = which === 'b' ? value || null : $comparisonTraditionB;
		if (nextA && nextB) {
			$selectedEvent = null;
			$selectedSplit = null;
		}
	}

	function detailKindLabel(detailTradition: DetailTradition): string {
		return detailTradition.kind.replace(/-/g, ' ');
	}

	function kindLabel(kind: DetailTraditionKind): string {
		return kind.replace(/-/g, ' ');
	}

	function toggleDetailKind(kind: DetailTraditionKind) {
		selectedDetailTraditionKinds.update((current) => {
			const next = new Set(current);
			if (next.has(kind)) next.delete(kind);
			else next.add(kind);
			return next;
		});
	}

	let hasFilters = $derived(
		$selectedCategories.size > 0 || $minImportance > 1 || $selectedDetailTraditionKinds.size > 0
	);
	let compareReady = $derived(Boolean($comparisonTraditionA && $comparisonTraditionB));
	let searchResults = $derived.by(() => {
		const query = $traditionSearchQuery.trim().toLowerCase();
		if (!query) return [] as SearchResult[];

		const topLevel = $traditions.map((tradition) => ({
			id: tradition.id,
			type: 'tradition' as const,
			label: tradition.short_name,
			meta: tradition.name,
			tradition
		}));

		const detailed = $detailTraditions.map((detailTradition) => ({
			id: detailTradition.id,
			type: 'detail' as const,
			label: detailTradition.short_name,
			meta: detailTradition.name,
			detailTradition,
			parentTradition:
				$traditions.find((tradition) => tradition.id === detailTradition.parent_tradition_id) ?? null
		}));

		return [...topLevel, ...detailed]
			.filter((entry) => {
				const aliasText =
					entry.type === 'detail' ? entry.detailTradition.aliases?.join(' ').toLowerCase() ?? '' : '';
				return (
					entry.label.toLowerCase().includes(query) ||
					entry.meta.toLowerCase().includes(query) ||
					aliasText.includes(query)
				);
			})
			.sort((a, b) => {
				const scoreA = searchScore(`${a.label} ${a.meta}`, query);
				const scoreB = searchScore(`${b.label} ${b.meta}`, query);
				if (scoreA !== scoreB) return scoreA - scoreB;
				return a.label.localeCompare(b.label);
			})
			.slice(0, 8);
	});
</script>

<div class="filter-bar">
	<div class="filter-group">
		<span class="filter-label">Categories:</span>
		<div class="category-chips">
			{#each categories as [cat, info]}
				<button
					class="chip"
					class:active={$selectedCategories.has(cat)}
					style="--chip-color: {info.color}"
					onclick={() => toggleCategory(cat)}
				>
					<span class="chip-icon">{info.icon}</span>
					<span class="chip-text">{info.label}</span>
				</button>
			{/each}
		</div>
	</div>

	<div class="filter-group">
		<span class="filter-label">Importance:</span>
		<div class="importance-control">
			{#each [1, 2, 3, 4, 5] as level}
				<button
					class="imp-btn"
					class:active={$minImportance === level}
					onclick={() => ($minImportance = level)}
				>
					{level}+
				</button>
			{/each}
		</div>
	</div>

	<div class="filter-group search-group">
		<span class="filter-label">Find Stream:</span>
		<div class="search-shell">
			<input
				class="search-input"
				type="search"
				placeholder="Greek Orthodox, Calvary Chapel, Mars Hill..."
				value={$traditionSearchQuery}
				oninput={(event) => ($traditionSearchQuery = (event.target as HTMLInputElement).value)}
			/>
			{#if $traditionSearchQuery.trim() && searchResults.length}
				<div class="search-results">
					{#each searchResults as result}
						<button class="search-result" onclick={() => selectSearchResult(result)}>
							<span class="result-label">{result.label}</span>
							<span class="result-meta">
								{#if result.type === 'detail'}
									{detailKindLabel(result.detailTradition)} under
									{result.parentTradition?.short_name ?? result.detailTradition.parent_tradition_id}
								{:else}
									{result.meta}
								{/if}
							</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</div>

	<div class="filter-group compare-group">
		<span class="filter-label">Compare:</span>
		<div class="compare-controls">
			<select
				class="compare-select"
				value={$comparisonTraditionA ?? ''}
				onchange={(e) => setComparison('a', (e.target as HTMLSelectElement).value)}
			>
				<option value="">Tradition A</option>
				{#each $traditions as t}
					<option value={t.id}>{t.short_name}</option>
				{/each}
			</select>
			<select
				class="compare-select"
				value={$comparisonTraditionB ?? ''}
				onchange={(e) => setComparison('b', (e.target as HTMLSelectElement).value)}
			>
				<option value="">Tradition B</option>
				{#each $traditions as t}
					<option value={t.id}>{t.short_name}</option>
				{/each}
			</select>
			{#if compareReady || $comparisonTraditionA || $comparisonTraditionB}
				<button class="clear-btn" onclick={clearComparison}>Clear compare</button>
			{/if}
		</div>
	</div>

	<div class="filter-group">
		<span class="filter-label">Smaller Traditions:</span>
		<button class="chip" class:active={$showDetailTraditions} onclick={() => ($showDetailTraditions = !$showDetailTraditions)}>
			<span class="chip-text">{$showDetailTraditions ? 'Shown As Streams' : 'Hidden'}</span>
		</button>
	</div>

	<div class="filter-group">
		<span class="filter-label">Kinds:</span>
		<div class="category-chips">
			{#each detailKinds as kind}
				<button class="chip" class:active={$selectedDetailTraditionKinds.has(kind)} onclick={() => toggleDetailKind(kind)}>
					<span class="chip-text">{kindLabel(kind)}</span>
				</button>
			{/each}
		</div>
	</div>

	<div class="filter-status">
		<span class="count">{$filteredEvents.length} / {$events.length} events</span>
		{#if hasFilters}
			<button class="clear-btn" onclick={clearFilters}>Clear filters</button>
		{/if}
	</div>
</div>

<style>
	.filter-bar {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		padding: 0.4rem 1.5rem;
		background: var(--color-bg-secondary);
		border-bottom: 1px solid var(--color-border);
		flex-shrink: 0;
		overflow-x: auto;
	}

	.filter-group {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex-shrink: 0;
	}

	.filter-label {
		font-family: var(--font-ui);
		font-size: 0.7rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		white-space: nowrap;
	}

	.category-chips {
		display: flex;
		gap: 0.2rem;
		flex-wrap: nowrap;
	}

	.chip {
		display: flex;
		align-items: center;
		gap: 0.2rem;
		padding: 0.2rem 0.4rem;
		border: 1px solid var(--color-border);
		border-radius: 4px;
		font-size: 0.7rem;
		transition: all 0.15s;
		white-space: nowrap;
	}

	.chip:hover {
		border-color: var(--chip-color);
	}

	.chip.active {
		background: color-mix(in srgb, var(--chip-color) 20%, transparent);
		border-color: var(--chip-color);
		color: var(--chip-color);
	}

	.chip-icon {
		font-size: 0.8rem;
	}

	.chip-text {
		font-family: var(--font-ui);
	}

	.importance-control {
		display: flex;
		gap: 0.15rem;
	}

	.compare-group {
		min-width: 0;
	}

	.search-group {
		position: relative;
		min-width: 0;
	}

	.search-shell {
		position: relative;
	}

	.search-input {
		width: 220px;
		padding: 0.3rem 0.5rem;
		font-size: 0.72rem;
		border-radius: 4px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text);
		font-family: var(--font-ui);
		outline: none;
	}

	.search-input:focus {
		border-color: var(--color-accent-dim);
	}

	.search-results {
		position: absolute;
		top: calc(100% + 0.3rem);
		left: 0;
		width: 280px;
		z-index: 50;
		display: flex;
		flex-direction: column;
		padding: 0.35rem;
		border: 1px solid var(--color-border);
		border-radius: 10px;
		background: color-mix(in srgb, var(--color-bg-secondary) 96%, transparent);
		box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22);
	}

	.search-result {
		padding: 0.45rem 0.5rem;
		border-radius: 8px;
		text-align: left;
		transition: background 0.15s ease;
	}

	.search-result:hover {
		background: color-mix(in srgb, var(--color-accent) 10%, transparent);
	}

	.result-label,
	.result-meta {
		display: block;
		font-family: var(--font-ui);
	}

	.result-label {
		font-size: 0.76rem;
		color: var(--color-text);
	}

	.result-meta {
		font-size: 0.67rem;
		color: var(--color-text-muted);
		margin-top: 0.15rem;
	}

	.compare-controls {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		flex-wrap: nowrap;
	}

	.compare-select {
		padding: 0.25rem 0.45rem;
		font-size: 0.72rem;
		border-radius: 4px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text);
		font-family: var(--font-ui);
		outline: none;
	}

	.compare-select:focus {
		border-color: var(--color-accent-dim);
	}

	.imp-btn {
		width: 28px;
		height: 24px;
		border: 1px solid var(--color-border);
		border-radius: 3px;
		font-size: 0.7rem;
		font-family: var(--font-ui);
		transition: all 0.15s;
	}

	.imp-btn:hover {
		border-color: var(--color-accent-dim);
	}

	.imp-btn.active {
		background: var(--color-accent-dim);
		border-color: var(--color-accent);
		color: white;
	}

	.filter-status {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-shrink: 0;
	}

	.count {
		font-family: var(--font-ui);
		font-size: 0.7rem;
		color: var(--color-text-muted);
		white-space: nowrap;
	}

	.clear-btn {
		font-size: 0.7rem;
		color: var(--color-accent);
		text-decoration: underline;
		white-space: nowrap;
	}

	.clear-btn:hover {
		color: var(--color-text);
	}
</style>
