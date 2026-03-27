<script lang="ts">
	import { perspective, searchQuery, viewStart, viewEnd, selectedTradition, traditions } from '$lib/stores';
	import { PERSPECTIVE_INFO } from '$lib/types';
	import type { Perspective } from '$lib/types';

	const perspectives: Perspective[] = ['neutral', 'protestant', 'catholic', 'orthodox'];

	function resetZoom() {
		$viewStart = 0;
		$viewEnd = 2050;
	}
</script>

<header class="header">
	<div class="header-left">
		<button class="title-button" onclick={resetZoom} aria-label="Reset zoom to the full timeline">
			<span class="cross">✝</span> Church History Timeline
		</button>
		<span class="subtitle">From Christ to Today</span>
	</div>

	<div class="header-center">
		<div class="search-box">
			<svg class="search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
			</svg>
			<input
				type="text"
				placeholder="Search events, figures, locations..."
				bind:value={$searchQuery}
			/>
		</div>
	</div>

	<div class="header-right">
		<div class="tradition-selector">
			<label class="selector-label" for="tradition-select">Focus:</label>
			<select
				id="tradition-select"
				class="tradition-select"
				value={$selectedTradition ?? ''}
				onchange={(e) => {
					const val = (e.target as HTMLSelectElement).value;
					$selectedTradition = val || null;
				}}
			>
				<option value="">All traditions</option>
				{#each $traditions as t}
					<option value={t.id} style="color: {t.color}">
						{t.short_name}
					</option>
				{/each}
			</select>
		</div>
		<div class="perspective-toggle">
			<span class="perspective-label">View:</span>
			{#each perspectives as p}
				<button
					class="perspective-btn"
					class:active={$perspective === p}
					style="--p-color: {PERSPECTIVE_INFO[p].color}"
					onclick={() => ($perspective = p)}
				>
					{PERSPECTIVE_INFO[p].label}
				</button>
			{/each}
		</div>
	</div>
</header>

<style>
	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.5rem 1.5rem;
		background: var(--color-bg-secondary);
		border-bottom: 1px solid var(--color-border);
		z-index: 100;
		gap: 1rem;
		flex-shrink: 0;
	}

	.header-left {
		display: flex;
		align-items: baseline;
		gap: 1rem;
		flex-shrink: 0;
	}

	.title-button {
		font-size: 1.2rem;
		cursor: pointer;
		white-space: nowrap;
		transition: opacity 0.2s;
		font-family: var(--font-display);
		font-weight: 600;
		color: var(--color-accent);
		line-height: 1.3;
	}

	.title-button:hover {
		opacity: 0.8;
	}

	.cross {
		color: var(--color-accent);
		font-size: 1.4rem;
	}

	.subtitle {
		font-family: var(--font-body);
		font-style: italic;
		color: var(--color-text-muted);
		font-size: 0.9rem;
		white-space: nowrap;
	}

	.header-center {
		flex: 1;
		max-width: 400px;
		min-width: 200px;
	}

	.search-box {
		position: relative;
		display: flex;
		align-items: center;
	}

	.search-icon {
		position: absolute;
		left: 10px;
		color: var(--color-text-muted);
		pointer-events: none;
	}

	.search-box input {
		width: 100%;
		padding: 0.4rem 0.75rem 0.4rem 2rem;
		background: var(--color-bg-tertiary);
		border: 1px solid var(--color-border);
		border-radius: 6px;
		color: var(--color-text);
		font-family: var(--font-ui);
		font-size: 0.85rem;
		outline: none;
		transition: border-color 0.2s;
	}

	.search-box input:focus {
		border-color: var(--color-accent-dim);
	}

	.search-box input::placeholder {
		color: var(--color-text-muted);
	}

	.header-right {
		flex-shrink: 0;
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.tradition-selector {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.selector-label {
		font-family: var(--font-ui);
		font-size: 0.75rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.tradition-select {
		padding: 0.3rem 0.5rem;
		font-size: 0.75rem;
		border-radius: 4px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text);
		font-family: var(--font-ui);
		cursor: pointer;
		outline: none;
	}

	.tradition-select:focus {
		border-color: var(--color-accent-dim);
	}

	.perspective-toggle {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	.perspective-label {
		font-family: var(--font-ui);
		font-size: 0.75rem;
		color: var(--color-text-muted);
		margin-right: 0.25rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.perspective-btn {
		padding: 0.3rem 0.6rem;
		font-size: 0.75rem;
		border-radius: 4px;
		border: 1px solid var(--color-border);
		transition: all 0.2s;
		white-space: nowrap;
	}

	.perspective-btn:hover {
		border-color: var(--p-color);
		color: var(--p-color);
	}

	.perspective-btn.active {
		background: var(--p-color);
		border-color: var(--p-color);
		color: white;
	}

	@media (max-width: 900px) {
		.header {
			flex-wrap: wrap;
			padding: 0.5rem 1rem;
		}
		.subtitle { display: none; }
		.header-center { order: 3; max-width: 100%; min-width: 100%; }
		.perspective-label, .selector-label { display: none; }
	}
</style>
