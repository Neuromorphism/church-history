<script lang="ts">
	import { DOCTRINE_TOPIC_INFO } from '$lib/types';
	import type { ChurchEvent, DeveloperSplitEmphasis, Split } from '$lib/types';
	import { describeRibbonPath, yearLabel } from '$lib/timeline/geometry';
	import type { TimelineSemanticModel } from '$lib/timeline/model';

	let {
		model,
		width,
		height,
		splitEmphasis,
		onSelectEvent,
		onSelectSplit
	} = $props<{
		model: TimelineSemanticModel;
		width: number;
		height: number;
		splitEmphasis: DeveloperSplitEmphasis;
		onSelectEvent: (event: ChurchEvent) => void;
		onSelectSplit: (split: Split) => void;
	}>();

	function ribbonWidth(segment: TimelineSemanticModel['segments'][number]): number {
		return segment.isFocus ? 20 : 10 + Math.min(segment.traditionCount, 4) * 1.35;
	}

	function sepia(color: string): string {
		return `color-mix(in srgb, ${color} 38%, #8c6239)`;
	}

	function splitColor(marker: TimelineSemanticModel['splitMarkers'][number]): string {
		if (splitEmphasis === 'topic-first' && marker.primaryTopic) {
			return DOCTRINE_TOPIC_INFO[marker.primaryTopic].color;
		}
		return '#8c6239';
	}

	function noteWidth(text: string): number {
		return Math.max(78, Math.min(210, text.length * 6 + 18));
	}
</script>

<svg {width} {height}>
	<rect x="0" y="0" width={width} height={height} class="paper" />

	{#each model.eraRegions as region}
		<rect
			x={region.x}
			y={model.bounds.chartTop}
			width={region.w}
			height={model.bounds.chartHeight}
			fill={region.color}
			opacity="0.05"
		/>
	{/each}

	<line
		x1={model.bounds.plotLeft}
		y1={model.bounds.chartTop - 10}
		x2={model.bounds.plotRight}
		y2={model.bounds.chartTop - 10}
		class="axis-line"
	/>

	{#each model.ticks as tick}
		<line
			x1={tick.x}
			y1={model.bounds.chartTop - 14}
			x2={tick.x}
			y2={model.bounds.chartBottom}
			class="grid-line"
		/>
		<text x={tick.x} y={model.bounds.chartTop - 18} text-anchor="middle" class="tick-label">
			{yearLabel(tick.year)}
		</text>
	{/each}

	{#each model.segments as segment}
		<path
			d={describeRibbonPath(segment.x1, segment.x2, segment.y, segment.parentY, ribbonWidth(segment))}
			fill={sepia(segment.color)}
			opacity={segment.isFocus ? 0.9 : 0.74}
			class="flow-band"
		/>
		<path
			d={describeRibbonPath(segment.x1, segment.x2, segment.y, segment.parentY, ribbonWidth(segment))}
			fill="none"
			stroke="rgba(76, 59, 39, 0.32)"
			stroke-width="1"
			stroke-linejoin="round"
		/>

		{#if segment.showLabel}
			<text x={segment.labelX} y={segment.y + 4} text-anchor="middle" class="segment-label">
				{segment.label}
			</text>
		{/if}
	{/each}

	{#each model.splitMarkers as marker}
		<line
			x1={marker.x}
			y1={marker.parentY}
			x2={marker.x}
			y2={marker.labelY + 4}
			class="split-rule"
			style="--split-color: {splitColor(marker)}"
		/>
		<rect
			x={marker.x - 8}
			y={marker.parentY - 8}
			width="16"
			height="16"
			class="split-hit"
			onclick={() => onSelectSplit(marker.split)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectSplit(marker.split)}
		/>
		<rect
			x={marker.x - 2.3}
			y={marker.parentY - 2.3}
			width="4.6"
			height="4.6"
			class="split-node"
			style="--split-color: {splitColor(marker)}"
		/>
		{#if marker.showLabel}
			<rect
				x={marker.x + 8}
				y={marker.labelY - 10}
				width={Math.max(88, marker.title.length * 5.7 + 38)}
				height="16"
				class="cartouche"
			/>
			<text x={marker.x + 14} y={marker.labelY + 1} class="split-label">
				{marker.year} · {marker.title}
			</text>
		{/if}
	{/each}

	{#each model.eventAnnotations as annotation}
		<line
			x1={annotation.x}
			y1={annotation.anchorY}
			x2={annotation.x}
			y2={annotation.lineEndY}
			class="event-stem"
			style="--event-color: {annotation.color}"
		/>
		<circle
			cx={annotation.x}
			cy={annotation.anchorY}
			r={annotation.isSelected ? annotation.radius + 1.2 : annotation.radius}
			class="event-dot"
			style="--event-color: {annotation.color}"
			onclick={() => onSelectEvent(annotation.event)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectEvent(annotation.event)}
		/>

		{#if annotation.drawLabel}
			<rect
				x={annotation.x - noteWidth(annotation.labelText) / 2}
				y={annotation.labelY - 12}
				width={noteWidth(annotation.labelText)}
				height="19"
				class="note-box"
			/>
			<text x={annotation.x} y={annotation.labelY + 1} text-anchor="middle" class="event-label">
				{annotation.labelText}
			</text>
		{/if}
	{/each}
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.paper {
		fill: #efe4c9;
	}

	.axis-line,
	.grid-line,
	.split-rule {
		stroke: rgba(92, 70, 44, 0.28);
		stroke-width: 1;
	}

	.tick-label,
	.segment-label,
	.split-label,
	.event-label {
		font-family: var(--font-ui);
		fill: rgba(72, 53, 31, 0.9);
	}

	.tick-label {
		font-size: 10px;
	}

	.segment-label {
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.flow-band {
		filter: drop-shadow(0 1px 0 rgba(255, 255, 255, 0.18));
	}

	.split-hit {
		fill: transparent;
		cursor: pointer;
	}

	.split-node {
		fill: var(--split-color, #8c6239);
		stroke: rgba(72, 53, 31, 0.42);
		stroke-width: 0.8;
	}

	.cartouche,
	.note-box {
		fill: rgba(255, 248, 232, 0.92);
		stroke: rgba(92, 70, 44, 0.24);
		stroke-width: 1;
		rx: 3;
	}

	.split-label,
	.event-label {
		font-size: 9.5px;
	}

	.event-stem {
		stroke: color-mix(in srgb, var(--event-color) 55%, #7c5e3e);
		stroke-width: 1;
		opacity: 0.8;
	}

	.event-dot {
		fill: color-mix(in srgb, var(--event-color) 68%, #9b7650);
		stroke: rgba(72, 53, 31, 0.45);
		stroke-width: 1;
		cursor: pointer;
	}
</style>
