<script lang="ts">
	import { events, filteredEvents, viewStart, viewEnd } from '$lib/stores';
	import { ERA_INFO } from '$lib/types';
	import type { Era } from '$lib/types';

	let container: HTMLDivElement;
	let isDragging = false;

	const MIN_YEAR = 0;
	const MAX_YEAR = 2050;
	const RANGE = MAX_YEAR - MIN_YEAR;

	let vpLeft = $derived(($viewStart - MIN_YEAR) / RANGE * 100);
	let vpWidth = $derived(($viewEnd - $viewStart) / RANGE * 100);

	function handleMouseDown(e: MouseEvent) {
		isDragging = true;
		handleDrag(e);
	}

	function handleDrag(e: MouseEvent) {
		if (!isDragging && e.type === 'mousemove') return;
		const rect = container.getBoundingClientRect();
		const ratio = (e.clientX - rect.left) / rect.width;
		const year = MIN_YEAR + ratio * RANGE;
		const halfRange = ($viewEnd - $viewStart) / 2;
		$viewStart = Math.max(MIN_YEAR - 50, year - halfRange);
		$viewEnd = $viewStart + halfRange * 2;
	}

	function handleMouseUp() {
		isDragging = false;
	}
</script>

<svelte:window onmouseup={handleMouseUp} onmousemove={handleDrag} />

<div
	class="minimap"
	bind:this={container}
	onmousedown={handleMouseDown}
	role="slider"
	aria-label="Timeline navigation"
	aria-valuemin={MIN_YEAR}
	aria-valuemax={MAX_YEAR}
	aria-valuenow={Math.round(($viewStart + $viewEnd) / 2)}
	tabindex="0"
>
	<!-- Era colors -->
	{#each Object.entries(ERA_INFO) as [era, info]}
		{@const left = ((info.start - MIN_YEAR) / RANGE) * 100}
		{@const width = ((info.end - info.start) / RANGE) * 100}
		<div
			class="era-band"
			style="left: {left}%; width: {width}%; background: {info.color};"
		></div>
	{/each}

	<!-- Event density indicators -->
	{#each $filteredEvents as event}
		{@const left = ((event.year - MIN_YEAR) / RANGE) * 100}
		<div
			class="event-tick"
			style="left: {left}%; height: {event.importance * 20}%; opacity: {0.3 + event.importance * 0.14};"
		></div>
	{/each}

	<!-- Viewport indicator -->
	<div
		class="viewport"
		style="left: {vpLeft}%; width: {Math.max(vpWidth, 1)}%;"
	></div>
</div>

<style>
	.minimap {
		position: relative;
		height: 24px;
		background: var(--color-bg-tertiary);
		border-top: 1px solid var(--color-border);
		cursor: pointer;
		flex-shrink: 0;
		overflow: hidden;
	}

	.era-band {
		position: absolute;
		top: 0;
		height: 100%;
		opacity: 0.15;
	}

	.event-tick {
		position: absolute;
		bottom: 0;
		width: 1px;
		background: var(--color-accent);
	}

	.viewport {
		position: absolute;
		top: 0;
		height: 100%;
		background: color-mix(in srgb, var(--color-accent) 15%, transparent);
		border-left: 2px solid var(--color-accent);
		border-right: 2px solid var(--color-accent);
		pointer-events: none;
	}
</style>
