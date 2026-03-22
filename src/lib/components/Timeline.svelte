<script lang="ts">
	import { onMount } from 'svelte';
	import { filteredEvents, viewStart, viewEnd, selectedEvent, minImportance } from '$lib/stores';
	import { ERA_INFO, CATEGORY_INFO } from '$lib/types';
	import type { ChurchEvent, Era } from '$lib/types';

	let container: HTMLDivElement;
	let width = $state(1200);
	let height = $state(600);
	let isDragging = false;
	let dragStartX = 0;
	let dragStartViewStart = 0;
	let dragStartViewEnd = 0;

	// Compute layout positions for events
	interface LayoutEvent {
		event: ChurchEvent;
		x: number;
		y: number;
		row: number;
	}

	let yearRange = $derived($viewEnd - $viewStart);
	let pixelsPerYear = $derived(width / yearRange);

	let layoutEvents = $derived(computeLayout($filteredEvents, $viewStart, $viewEnd, width, height));

	function computeLayout(
		events: ChurchEvent[],
		vStart: number,
		vEnd: number,
		w: number,
		h: number
	): LayoutEvent[] {
		const visible = events.filter(
			(e) => e.year >= vStart - 10 && e.year <= vEnd + 10
		);

		const ppY = w / (vEnd - vStart);
		const rows: number[][] = []; // each row tracks end-x of last placed item

		return visible.map((event) => {
			const x = (event.year - vStart) * ppY;
			const itemWidth = Math.max(80, event.title.length * 5);

			let row = 0;
			for (let i = 0; i < rows.length; i++) {
				if (!rows[i].length || rows[i][rows[i].length - 1] < x - 8) {
					row = i;
					break;
				}
				row = i + 1;
			}

			if (!rows[row]) rows[row] = [];
			rows[row].push(x + itemWidth);

			return { event, x, y: 0, row };
		});
	}

	function yearToX(year: number): number {
		return ((year - $viewStart) / yearRange) * width;
	}

	function getTickYears(): number[] {
		const ticks: number[] = [];
		let interval: number;

		if (yearRange > 1500) interval = 200;
		else if (yearRange > 800) interval = 100;
		else if (yearRange > 300) interval = 50;
		else if (yearRange > 100) interval = 25;
		else if (yearRange > 50) interval = 10;
		else interval = 5;

		const start = Math.ceil($viewStart / interval) * interval;
		for (let y = start; y <= $viewEnd; y += interval) {
			ticks.push(y);
		}
		return ticks;
	}

	function getEraRegions(): { era: Era; x: number; w: number; color: string; label: string }[] {
		return Object.entries(ERA_INFO)
			.filter(([_, info]) => info.end > $viewStart && info.start < $viewEnd)
			.map(([era, info]) => {
				const clampedStart = Math.max(info.start, $viewStart);
				const clampedEnd = Math.min(info.end, $viewEnd);
				return {
					era: era as Era,
					x: yearToX(clampedStart),
					w: yearToX(clampedEnd) - yearToX(clampedStart),
					color: info.color,
					label: info.label
				};
			});
	}

	function handleWheel(e: WheelEvent) {
		e.preventDefault();
		const rect = container.getBoundingClientRect();
		const mouseX = e.clientX - rect.left;
		const mouseYear = $viewStart + (mouseX / width) * yearRange;

		const zoomFactor = e.deltaY > 0 ? 1.15 : 0.87;
		const newRange = Math.max(30, Math.min(2100, yearRange * zoomFactor));

		const ratio = mouseX / width;
		$viewStart = Math.max(-50, mouseYear - newRange * ratio);
		$viewEnd = $viewStart + newRange;

		// Auto-adjust importance filter based on zoom
		if (newRange > 1200) $minImportance = 3;
		else if (newRange > 500) $minImportance = 2;
		else $minImportance = 1;
	}

	function handleMouseDown(e: MouseEvent) {
		if (e.button !== 0) return;
		isDragging = true;
		dragStartX = e.clientX;
		dragStartViewStart = $viewStart;
		dragStartViewEnd = $viewEnd;
		container.style.cursor = 'grabbing';
	}

	function handleMouseMove(e: MouseEvent) {
		if (!isDragging) return;
		const dx = e.clientX - dragStartX;
		const yearDelta = (dx / width) * yearRange;
		$viewStart = dragStartViewStart - yearDelta;
		$viewEnd = dragStartViewEnd - yearDelta;
	}

	function handleMouseUp() {
		isDragging = false;
		if (container) container.style.cursor = 'grab';
	}

	function selectEvent(event: ChurchEvent) {
		$selectedEvent = $selectedEvent?.id === event.id ? null : event;
	}

	function getEventRadius(importance: number): number {
		if (pixelsPerYear > 15) return 3 + importance * 3;
		if (pixelsPerYear > 5) return 2 + importance * 2.5;
		return 1 + importance * 2;
	}

	function getEventColor(event: ChurchEvent): string {
		return ERA_INFO[event.era]?.color ?? '#888';
	}

	onMount(() => {
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) {
				width = entry.contentRect.width;
				height = entry.contentRect.height;
			}
		});
		observer.observe(container);
		return () => observer.disconnect();
	});

	let ticks = $derived(getTickYears());
	let eraRegions = $derived(getEraRegions());
</script>

<div
	class="timeline-container"
	bind:this={container}
	onwheel={handleWheel}
	onmousedown={handleMouseDown}
	onmousemove={handleMouseMove}
	onmouseup={handleMouseUp}
	onmouseleave={handleMouseUp}
	role="application"
	aria-label="Interactive church history timeline"
>
	<svg {width} {height}>
		<!-- Era background bands -->
		{#each eraRegions as region}
			<rect
				x={region.x}
				y={0}
				width={region.w}
				height={height}
				fill={region.color}
				opacity="0.06"
			/>
			{#if region.w > 80}
				<text
					x={region.x + region.w / 2}
					y={height - 8}
					text-anchor="middle"
					class="era-bg-label"
					fill={region.color}
					opacity="0.3"
				>
					{region.label}
				</text>
			{/if}
		{/each}

		<!-- Year grid lines and labels -->
		{#each ticks as year}
			{@const x = yearToX(year)}
			<line x1={x} y1={0} x2={x} y2={height} stroke="var(--color-border)" stroke-width="0.5" opacity="0.5" />
			<text x={x} y={16} text-anchor="middle" class="tick-label">
				{year < 0 ? `${Math.abs(year)} BC` : year === 0 ? '1 AD' : `${year}`}
			</text>
		{/each}

		<!-- Central timeline axis -->
		<line
			x1={0} y1={height / 2}
			x2={width} y2={height / 2}
			stroke="var(--color-accent-dim)"
			stroke-width="2"
			opacity="0.4"
		/>

		<!-- Events -->
		{#each layoutEvents as le}
			{@const r = getEventRadius(le.event.importance)}
			{@const isAbove = le.row % 2 === 0}
			{@const yOffset = (Math.floor(le.row / 2) + 1) * (r * 2 + 22)}
			{@const cy = isAbove ? height / 2 - yOffset : height / 2 + yOffset}
			{@const isSelected = $selectedEvent?.id === le.event.id}
			{@const color = getEventColor(le.event)}

			<!-- Connector line from axis to dot -->
			<line
				x1={le.x} y1={height / 2}
				x2={le.x} y2={cy}
				stroke={color}
				stroke-width={isSelected ? 2 : 1}
				opacity={isSelected ? 0.8 : 0.3}
			/>

			<!-- Event dot -->
			<circle
				cx={le.x}
				cy={cy}
				r={isSelected ? r + 3 : r}
				fill={color}
				stroke={isSelected ? 'var(--color-accent)' : 'none'}
				stroke-width={isSelected ? 2 : 0}
				opacity={isSelected ? 1 : 0.85}
				class="event-dot"
				onclick={(e) => { e.stopPropagation(); selectEvent(le.event); }}
				role="button"
				tabindex="0"
				onkeydown={(e) => e.key === 'Enter' && selectEvent(le.event)}
			>
				<title>{le.event.title} ({le.event.year})</title>
			</circle>

			<!-- Event label (shown when zoomed in enough or high importance) -->
			{#if pixelsPerYear > 3 || le.event.importance >= 4}
				<text
					x={le.x}
					y={isAbove ? cy - r - 4 : cy + r + 12}
					text-anchor="middle"
					class="event-label"
					class:selected={isSelected}
					fill={isSelected ? 'var(--color-accent)' : 'var(--color-text-secondary)'}
					onclick={(e) => { e.stopPropagation(); selectEvent(le.event); }}
					role="button"
					tabindex="-1"
				>
					{#if pixelsPerYear > 8 || le.event.importance >= 5}
						{le.event.title.length > 30 ? le.event.title.slice(0, 28) + '...' : le.event.title}
					{:else}
						{le.event.year}
					{/if}
				</text>
			{/if}
		{/each}
	</svg>

	<!-- Zoom hint -->
	<div class="zoom-hint">
		<span>Scroll to zoom · Drag to pan · Click events for details</span>
		<span class="year-range">{Math.round($viewStart)} – {Math.round($viewEnd)} AD</span>
	</div>
</div>

<style>
	.timeline-container {
		flex: 1;
		overflow: hidden;
		cursor: grab;
		position: relative;
		background: var(--color-bg);
		user-select: none;
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.tick-label {
		font-family: var(--font-ui);
		font-size: 11px;
		fill: var(--color-text-muted);
	}

	.era-bg-label {
		font-family: var(--font-display);
		font-size: 13px;
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}

	.event-dot {
		cursor: pointer;
		transition: r 0.15s, opacity 0.15s;
	}

	.event-dot:hover {
		opacity: 1;
	}

	.event-label {
		font-family: var(--font-ui);
		font-size: 10px;
		pointer-events: all;
		cursor: pointer;
		transition: fill 0.15s;
	}

	.event-label.selected {
		font-weight: 600;
		font-size: 11px;
	}

	.event-label:hover {
		fill: var(--color-accent) !important;
	}

	.zoom-hint {
		position: absolute;
		bottom: 8px;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		gap: 2rem;
		font-family: var(--font-ui);
		font-size: 0.7rem;
		color: var(--color-text-muted);
		background: color-mix(in srgb, var(--color-bg) 80%, transparent);
		padding: 4px 12px;
		border-radius: 4px;
		backdrop-filter: blur(4px);
	}

	.year-range {
		color: var(--color-accent-dim);
		font-weight: 500;
	}
</style>
