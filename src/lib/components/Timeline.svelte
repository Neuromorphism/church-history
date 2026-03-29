<script lang="ts">
	import { onMount } from 'svelte';
	import {
		detailTraditions,
		developerLabelDensity,
		developerSplitEmphasis,
		developerVisualizationStyle,
		expandedTimelinePaths,
		filteredEvents,
		minImportance,
		selectedDetailTraditionKinds,
		showDetailTraditions,
		selectedDetailTradition,
		selectedEvent,
		selectedSplit,
		selectedTradition,
		splits,
		streamTopology,
		traditions,
		viewEnd,
		viewStart
	} from '$lib/stores';
	import { DEVELOPER_VISUALIZATION_INFO } from '$lib/types';
	import type { ChurchEvent, Split } from '$lib/types';
	import LineageLinesRenderer from '$lib/components/renderers/LineageLinesRenderer.svelte';
	import PopulationStreamRenderer from '$lib/components/renderers/PopulationStreamRenderer.svelte';
	import MinardAtlasRenderer from '$lib/components/renderers/MinardAtlasRenderer.svelte';
	import IlluminatedManuscriptRenderer from '$lib/components/renderers/IlluminatedManuscriptRenderer.svelte';
	import ConstellationMapRenderer from '$lib/components/renderers/ConstellationMapRenderer.svelte';
	import { buildTimelineSemanticModel } from '$lib/timeline/model';
	import { describeLinePath } from '$lib/timeline/geometry';

	let container: HTMLDivElement;
	let width = $state(1200);
	let height = $state(600);
	let isDragging = false;
	let dragStartX = 0;
	let dragStartViewStart = 0;
	let dragStartViewEnd = 0;

	function clamp(value: number, min: number, max: number): number {
		return Math.min(max, Math.max(min, value));
	}

	function selectEvent(event: ChurchEvent) {
		$selectedSplit = null;
		$selectedEvent = $selectedEvent?.id === event.id ? null : event;
	}

	function selectSplit(split: Split) {
		$selectedEvent = null;
		$selectedSplit = $selectedSplit?.id === split.id ? null : split;
	}

	function selectDetail(detailId: string) {
		const detail = $detailTraditions.find((entry) => entry.id === detailId) ?? null;
		$selectedDetailTradition = $selectedDetailTradition?.id === detailId ? null : detail;
		if (detail) {
			$selectedTradition = detail.parent_tradition_id;
			$selectedEvent = null;
			$selectedSplit = null;
		}
	}

	function expandBranch(pathId: string) {
		if ($expandedTimelinePaths.has(pathId)) return;
		$expandedTimelinePaths = new Set([...$expandedTimelinePaths, pathId]);
		$selectedEvent = null;
		$selectedSplit = null;
	}

	function handleWheel(event: WheelEvent) {
		event.preventDefault();
		const rect = container.getBoundingClientRect();
		const mouseX = clamp(event.clientX - rect.left, 0, rect.width);
		const mouseYear = $viewStart + (mouseX / rect.width) * ($viewEnd - $viewStart);
		const zoomFactor = event.deltaY > 0 ? 1.15 : 0.87;
		const newRange = clamp(($viewEnd - $viewStart) * zoomFactor, 30, 2100);
		const ratio = mouseX / rect.width;

		$viewStart = Math.max(-50, mouseYear - newRange * ratio);
		$viewEnd = $viewStart + newRange;

		if (newRange > 1200) $minImportance = 3;
		else if (newRange > 500) $minImportance = 2;
		else $minImportance = 1;
	}

	function handleMouseDown(event: MouseEvent) {
		if (event.button !== 0) return;
		isDragging = true;
		dragStartX = event.clientX;
		dragStartViewStart = $viewStart;
		dragStartViewEnd = $viewEnd;
		container.style.cursor = 'grabbing';
	}

	function handleMouseMove(event: MouseEvent) {
		if (!isDragging) return;
		const dx = event.clientX - dragStartX;
		const yearDelta = (dx / width) * ($viewEnd - $viewStart);
		$viewStart = dragStartViewStart - yearDelta;
		$viewEnd = dragStartViewEnd - yearDelta;
	}

	function handleMouseUp() {
		isDragging = false;
		if (container) container.style.cursor = 'grab';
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

	let model = $derived(
		buildTimelineSemanticModel(
			$streamTopology,
			$filteredEvents,
			$splits,
			$traditions,
			$detailTraditions,
			$expandedTimelinePaths,
			$showDetailTraditions,
			$selectedDetailTraditionKinds,
			$selectedTradition,
			$selectedDetailTradition?.id ?? null,
			$selectedEvent,
			$selectedSplit,
			$viewStart,
			$viewEnd,
			width,
			height,
			$developerLabelDensity,
			$developerSplitEmphasis
		)
	);

	let styleInfo = $derived(DEVELOPER_VISUALIZATION_INFO[$developerVisualizationStyle]);
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class="timeline-container"
	class:style-population={$developerVisualizationStyle === 'population-stream'}
	class:style-minard={$developerVisualizationStyle === 'minard-atlas'}
	class:style-illuminated={$developerVisualizationStyle === 'illuminated-manuscript'}
	class:style-constellation={$developerVisualizationStyle === 'constellation-map'}
	bind:this={container}
	onwheel={handleWheel}
	onmousedown={handleMouseDown}
	onmousemove={handleMouseMove}
	onmouseup={handleMouseUp}
	onmouseleave={handleMouseUp}
	role="application"
	aria-label="Interactive church history stream timeline"
>
	{#if $developerVisualizationStyle === 'population-stream'}
		<PopulationStreamRenderer
			{model}
			{width}
			{height}
			splitEmphasis={$developerSplitEmphasis}
			onSelectEvent={selectEvent}
			onSelectSplit={selectSplit}
		/>
	{:else if $developerVisualizationStyle === 'minard-atlas'}
		<MinardAtlasRenderer
			{model}
			{width}
			{height}
			splitEmphasis={$developerSplitEmphasis}
			onSelectEvent={selectEvent}
			onSelectSplit={selectSplit}
		/>
	{:else if $developerVisualizationStyle === 'illuminated-manuscript'}
		<IlluminatedManuscriptRenderer
			{model}
			{width}
			{height}
			splitEmphasis={$developerSplitEmphasis}
			onSelectEvent={selectEvent}
			onSelectSplit={selectSplit}
		/>
	{:else if $developerVisualizationStyle === 'constellation-map'}
		<ConstellationMapRenderer
			{model}
			{width}
			{height}
			splitEmphasis={$developerSplitEmphasis}
			onSelectEvent={selectEvent}
			onSelectSplit={selectSplit}
		/>
	{:else}
		<LineageLinesRenderer
			{model}
			{width}
			{height}
			splitEmphasis={$developerSplitEmphasis}
			onSelectEvent={selectEvent}
			onSelectSplit={selectSplit}
		/>
	{/if}

	<div class="branch-toggle-layer">
		{#each model.segments as segment}
			{#if segment.canExpand && segment.expandX !== null && segment.x2 - segment.x1 > 34}
				<button
					class="branch-toggle"
					style={`left:${segment.expandX - 12}px; top:${segment.y - 12}px; --branch-color:${segment.color};`}
					onclick={() => expandBranch(segment.pathId)}
					aria-label={`Split ${segment.label} into ${segment.expandLabel}`}
					title={`Split into ${segment.expandLabel}`}
				>
					<span aria-hidden="true">+</span>
				</button>
			{/if}
		{/each}
	</div>

	<svg class="detail-overlay" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
		{#each model.detailTraditionStreams as stream}
			<path
				d={describeLinePath(stream.x1, stream.x2, stream.y, stream.parentY)}
				class="detail-stream"
				class:is-selected={stream.isSelected}
				style="--detail-color: {stream.parentTraditionColor}"
			/>
			{#if stream.hasEndpoint}
				<circle
					cx={stream.endpointX}
					cy={stream.y}
					r={stream.isSelected ? 5 : 3.6}
					class="detail-endpoint"
					style="--detail-color: {stream.parentTraditionColor}"
				/>
			{/if}
			{#if stream.showLabel}
				<text
					x={stream.labelX}
					y={stream.y - 6}
					text-anchor={stream.labelAnchor}
					class="detail-stream-label"
				>
					{stream.detailTradition.short_name}
				</text>
			{/if}
		{/each}

		{#each model.detailTraditionMarkers as marker}
			<line
				x1={marker.x}
				y1={marker.baseY}
				x2={marker.x}
				y2={marker.y}
				class="detail-stem"
				style="--detail-color: {marker.parentTraditionColor}"
			/>
			<circle
				cx={marker.x}
				cy={marker.y}
				r={marker.isSelected ? 8 : 5.5}
				class="detail-marker"
				style="--detail-color: {marker.parentTraditionColor}"
			/>
			{#if marker.showLabel}
				<text x={marker.x + 10} y={marker.y + 4} class="detail-label">
					{marker.detailTradition.short_name}
				</text>
			{/if}
		{/each}
	</svg>

	<div class="detail-hit-layer">
		{#each model.detailTraditionMarkers as marker}
			<button
				class="detail-hit"
				style={`left:${marker.x - 12}px; top:${marker.y - 12}px;`}
				onclick={() => selectDetail(marker.id)}
				aria-label={`Highlight ${marker.detailTradition.name}`}
			></button>
		{/each}
	</div>

	<div class="chart-hud">
		<span>Style: {styleInfo.label}</span>
		<span class="hud-sep">·</span>
		<span>Focus: {model.focusLabel}</span>
		<span class="hud-sep">·</span>
		<span>{Math.round($viewStart)} – {Math.round($viewEnd)} AD</span>
	</div>

	<div class="chart-tip">
		<span>{styleInfo.note}</span>
		<span class="hud-sep">·</span>
		<span>
			Scroll to zoom · Drag to pan · Click a branch’s + marker to split out its child branches ·
			Use Focus or search to highlight a tradition · Turn on Smaller Traditions when you want the
			micro-streams back
		</span>
	</div>

	{#if $selectedDetailTradition}
		<div class="detail-card">
			<div class="detail-card-kicker">Smaller Tradition Detail</div>
			<h4>{$selectedDetailTradition.name}</h4>
			<p>
				<strong>Kind:</strong>
				{$selectedDetailTradition.kind.replace(/-/g, ' ')}
			</p>
			<p>
				<strong>Span:</strong>
				{$selectedDetailTradition.start_year}
				-
				{$selectedDetailTradition.end_year ?? 'present'}
			</p>
			<p>{$selectedDetailTradition.origin_story}</p>
			<p>
				<strong>Doctrinal difference:</strong>
				{$selectedDetailTradition.doctrinal_difference_note}
			</p>
		</div>
	{/if}
</div>

<style>
	.timeline-container {
		flex: 1;
		position: relative;
		overflow: hidden;
		cursor: grab;
		user-select: none;
		background:
			radial-gradient(circle at top, color-mix(in srgb, var(--color-accent) 8%, transparent), transparent 48%),
			linear-gradient(180deg, var(--color-bg) 0%, color-mix(in srgb, var(--color-bg) 90%, #030305) 100%);
	}

	.timeline-container.style-population {
		background:
			radial-gradient(circle at 18% 12%, rgba(91, 192, 190, 0.12), transparent 28%),
			radial-gradient(circle at 82% 16%, rgba(80, 120, 220, 0.1), transparent 32%),
			linear-gradient(180deg, color-mix(in srgb, var(--color-bg) 92%, #0f172a) 0%, color-mix(in srgb, var(--color-bg) 84%, #022c22) 100%);
	}

	.timeline-container.style-minard {
		background: linear-gradient(180deg, #f4eddc 0%, #e9dcc1 100%);
	}

	.timeline-container.style-illuminated {
		background:
			radial-gradient(circle at 50% 0%, rgba(212, 168, 87, 0.16), transparent 34%),
			linear-gradient(180deg, #fbf3de 0%, #efe0bb 100%);
	}

	.timeline-container.style-constellation {
		background:
			radial-gradient(circle at 15% 18%, rgba(56, 189, 248, 0.16), transparent 24%),
			radial-gradient(circle at 78% 12%, rgba(129, 140, 248, 0.14), transparent 22%),
			linear-gradient(180deg, #08111f 0%, #101a33 52%, #172036 100%);
	}

	.chart-hud,
	.chart-tip {
		position: absolute;
		left: 14px;
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.35rem 0.6rem;
		border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
		background: color-mix(in srgb, var(--color-bg-secondary) 84%, transparent);
		backdrop-filter: blur(10px);
		border-radius: 999px;
		font-family: var(--font-ui);
		font-size: 0.72rem;
		color: var(--color-text-secondary);
		pointer-events: none;
	}

	.detail-overlay,
	.detail-hit-layer,
	.branch-toggle-layer {
		position: absolute;
		inset: 0;
	}

	.branch-toggle-layer {
		pointer-events: none;
	}

	.detail-overlay {
		pointer-events: none;
	}

	.detail-hit-layer {
		pointer-events: none;
	}

	.branch-toggle {
		position: absolute;
		width: 24px;
		height: 24px;
		display: grid;
		place-items: center;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--branch-color) 52%, white 28%);
		background: color-mix(in srgb, var(--branch-color) 18%, var(--color-bg-secondary));
		color: color-mix(in srgb, var(--branch-color) 18%, white 82%);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--color-bg) 42%, transparent),
			0 8px 18px color-mix(in srgb, var(--branch-color) 18%, transparent);
		font-family: var(--font-ui);
		font-size: 0.92rem;
		font-weight: 700;
		cursor: pointer;
		pointer-events: auto;
		transition:
			transform 0.16s ease,
			box-shadow 0.16s ease,
			background 0.16s ease;
	}

	.branch-toggle:hover {
		transform: scale(1.08);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--color-bg) 42%, transparent),
			0 10px 22px color-mix(in srgb, var(--branch-color) 22%, transparent);
		background: color-mix(in srgb, var(--branch-color) 24%, var(--color-bg-secondary));
	}

	.branch-toggle span {
		transform: translateY(-1px);
	}

	.detail-stem {
		stroke: color-mix(in srgb, var(--detail-color) 55%, white);
		stroke-width: 1.2;
		opacity: 0.7;
	}

	.detail-stream {
		fill: none;
		stroke: color-mix(in srgb, var(--detail-color) 76%, white);
		stroke-width: 3.2;
		stroke-linecap: round;
		stroke-linejoin: round;
		opacity: 0.8;
		filter: drop-shadow(0 0 4px color-mix(in srgb, var(--detail-color) 18%, transparent));
	}

	.detail-stream.is-selected {
		stroke-width: 4.6;
		opacity: 0.96;
	}

	.detail-marker {
		fill: color-mix(in srgb, var(--detail-color) 22%, var(--color-bg-secondary));
		stroke: color-mix(in srgb, var(--detail-color) 88%, white);
		stroke-width: 1.4;
	}

	.detail-endpoint {
		fill: color-mix(in srgb, var(--detail-color) 88%, white);
		stroke: color-mix(in srgb, var(--detail-color) 24%, white);
		stroke-width: 1.1;
	}

	.detail-label {
		font-family: var(--font-ui);
		font-size: 11px;
		fill: var(--color-text);
	}

	.detail-stream-label {
		font-family: var(--font-ui);
		font-size: 10px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		fill: var(--color-text);
	}

	.detail-hit {
		position: absolute;
		width: 24px;
		height: 24px;
		border-radius: 999px;
		pointer-events: auto;
	}

	.detail-card {
		position: absolute;
		right: 14px;
		top: 14px;
		max-width: 320px;
		padding: 0.85rem 0.95rem;
		border-radius: 14px;
		border: 1px solid color-mix(in srgb, var(--color-border) 88%, transparent);
		background: color-mix(in srgb, var(--color-bg-secondary) 88%, transparent);
		backdrop-filter: blur(10px);
		box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
	}

	.detail-card-kicker {
		font-family: var(--font-ui);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--color-accent);
		margin-bottom: 0.2rem;
	}

	.detail-card h4 {
		font-size: 0.98rem;
		margin-bottom: 0.35rem;
	}

	.detail-card p {
		font-size: 0.84rem;
		line-height: 1.6;
		color: var(--color-text-secondary);
		margin-top: 0.35rem;
	}

	.chart-hud {
		top: 12px;
	}

	.chart-tip {
		bottom: 12px;
	}

	.timeline-container.style-minard .chart-hud,
	.timeline-container.style-minard .chart-tip,
	.timeline-container.style-illuminated .chart-hud,
	.timeline-container.style-illuminated .chart-tip {
		background: color-mix(in srgb, #fff8e6 84%, transparent);
		border-color: rgba(109, 88, 66, 0.18);
		color: rgba(78, 58, 36, 0.88);
	}

	.timeline-container.style-constellation .chart-hud,
	.timeline-container.style-constellation .chart-tip {
		background: rgba(8, 17, 31, 0.62);
		border-color: rgba(147, 197, 253, 0.24);
		color: rgba(226, 232, 240, 0.92);
	}

	.hud-sep {
		color: var(--color-text-muted);
	}

	@media (max-width: 900px) {
		.chart-hud,
		.chart-tip {
			left: 10px;
			right: 10px;
			display: block;
			border-radius: 10px;
		}

		.chart-tip {
			display: none;
		}
	}
</style>
