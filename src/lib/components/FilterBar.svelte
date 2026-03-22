<script lang="ts">
	import { selectedCategories, minImportance, filteredEvents, events } from '$lib/stores';
	import { CATEGORY_INFO } from '$lib/types';
	import type { Category } from '$lib/types';

	const categories = Object.entries(CATEGORY_INFO) as [Category, typeof CATEGORY_INFO[Category]][];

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
	}

	let hasFilters = $derived($selectedCategories.size > 0 || $minImportance > 1);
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
