<script lang="ts">
	import { viewStart, viewEnd, selectedEra } from '$lib/stores';
	import { ERA_INFO } from '$lib/types';
	import type { Era } from '$lib/types';

	const eras = Object.entries(ERA_INFO) as [Era, typeof ERA_INFO[Era]][];

	function zoomToEra(era: Era) {
		const info = ERA_INFO[era];
		if ($selectedEra === era) {
			$selectedEra = null;
			$viewStart = 0;
			$viewEnd = 2050;
		} else {
			$selectedEra = era;
			$viewStart = info.start - 10;
			$viewEnd = info.end + 10;
		}
	}

	function getEraWidth(start: number, end: number): number {
		const totalSpan = 2025 - 30;
		return ((end - start) / totalSpan) * 100;
	}

	function getEraLeft(start: number): number {
		const totalSpan = 2025 - 30;
		return ((start - 30) / totalSpan) * 100;
	}
</script>

<div class="era-bar">
	<div class="era-track">
		{#each eras as [era, info]}
			<button
				class="era-segment"
				class:active={$selectedEra === era}
				style="
					left: {getEraLeft(info.start)}%;
					width: {getEraWidth(info.start, info.end)}%;
					--era-color: {info.color};
				"
				onclick={() => zoomToEra(era)}
				title="{info.label} ({info.start}–{info.end})"
			>
				<span class="era-label">{info.label}</span>
			</button>
		{/each}
	</div>
	<div class="era-viewport" style="
		left: {(($viewStart - 30) / (2025 - 30)) * 100}%;
		width: {(($viewEnd - $viewStart) / (2025 - 30)) * 100}%;
	"></div>
</div>

<style>
	.era-bar {
		position: relative;
		height: 36px;
		background: var(--color-bg-tertiary);
		border-bottom: 1px solid var(--color-border);
		flex-shrink: 0;
		padding: 0 1.5rem;
	}

	.era-track {
		position: relative;
		height: 100%;
		margin: 0 auto;
	}

	.era-segment {
		position: absolute;
		top: 2px;
		height: calc(100% - 4px);
		background: color-mix(in srgb, var(--era-color) 20%, transparent);
		border: 1px solid color-mix(in srgb, var(--era-color) 40%, transparent);
		border-radius: 3px;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		transition: all 0.2s;
		cursor: pointer;
	}

	.era-segment:hover {
		background: color-mix(in srgb, var(--era-color) 35%, transparent);
		border-color: var(--era-color);
	}

	.era-segment.active {
		background: color-mix(in srgb, var(--era-color) 50%, transparent);
		border-color: var(--era-color);
		z-index: 2;
	}

	.era-label {
		font-family: var(--font-ui);
		font-size: 0.65rem;
		font-weight: 500;
		color: var(--color-text-secondary);
		white-space: nowrap;
		text-overflow: ellipsis;
		overflow: hidden;
		padding: 0 4px;
		text-transform: uppercase;
		letter-spacing: 0.03em;
	}

	.era-segment.active .era-label,
	.era-segment:hover .era-label {
		color: var(--color-text);
	}

	.era-viewport {
		position: absolute;
		top: 0;
		height: 100%;
		border-left: 2px solid var(--color-accent);
		border-right: 2px solid var(--color-accent);
		pointer-events: none;
		z-index: 3;
		background: color-mix(in srgb, var(--color-accent) 5%, transparent);
	}
</style>
