<script lang="ts">
	import { DOCTRINE_TOPIC_INFO } from '$lib/types';
	import type { ChurchEvent, DeveloperSplitEmphasis, Split } from '$lib/types';
	import { describeLinePath, yearLabel } from '$lib/timeline/geometry';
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

	function splitColor(marker: TimelineSemanticModel['splitMarkers'][number]): string {
		if (splitEmphasis === 'topic-first' && marker.primaryTopic) {
			return DOCTRINE_TOPIC_INFO[marker.primaryTopic].color;
		}
		return '#7dd3fc';
	}
</script>

<svg {width} {height}>
	<rect x="0" y="0" width={width} height={height} class="night" />

	{#each model.eraRegions as region}
		<rect
			x={region.x}
			y={model.bounds.chartTop}
			width={region.w}
			height={model.bounds.chartHeight}
			fill={region.color}
			opacity="0.04"
		/>
	{/each}

	{#each model.ticks as tick}
		<line
			x1={tick.x}
			y1={model.bounds.chartTop}
			x2={tick.x}
			y2={model.bounds.chartBottom}
			class="grid-line"
		/>
		<text x={tick.x} y={model.bounds.chartTop + 16} text-anchor="middle" class="tick-label">
			{yearLabel(tick.year)}
		</text>
	{/each}

	{#each model.segments as segment}
		<path
			d={describeLinePath(segment.x1, segment.x2, segment.y, segment.parentY)}
			stroke={segment.color}
			stroke-width={segment.isFocus ? 3.6 : 1.4 + segment.traditionCount * 0.6}
			stroke-linecap="round"
			stroke-linejoin="round"
			opacity={segment.isFocus ? 0.9 : 0.42}
			class="constellation-link"
		/>

		{#if segment.showLabel}
			<text x={segment.labelX} y={segment.y - 8} text-anchor="middle" class="segment-label">
				{segment.label}
			</text>
		{/if}
	{/each}

	{#each model.splitMarkers as marker}
		<circle
			cx={marker.x}
			cy={marker.parentY}
			r={marker.isSelected ? 12 : 10}
			class="split-hit"
			onclick={() => onSelectSplit(marker.split)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectSplit(marker.split)}
		/>
		<circle
			cx={marker.x}
			cy={marker.parentY}
			r={marker.isSelected ? 6 : 4.8}
			class="split-star"
			style="--split-color: {splitColor(marker)}"
		/>
		<line
			x1={marker.x - 8}
			y1={marker.parentY}
			x2={marker.x + 8}
			y2={marker.parentY}
			class="star-ray"
			style="--split-color: {splitColor(marker)}"
		/>
		<line
			x1={marker.x}
			y1={marker.parentY - 8}
			x2={marker.x}
			y2={marker.parentY + 8}
			class="star-ray"
			style="--split-color: {splitColor(marker)}"
		/>
		{#if marker.showLabel}
			<text x={marker.x + 10} y={marker.labelY} class="split-label">
				{marker.year} · {marker.title}
			</text>
		{/if}
	{/each}

	{#each model.eventAnnotations as annotation}
		{#if annotation.drawLabel}
			<line
				x1={annotation.x}
				y1={annotation.anchorY}
				x2={annotation.x}
				y2={annotation.lineEndY}
				class="event-stem"
				style="--event-color: {annotation.color}"
			/>
		{/if}

		<circle
			cx={annotation.x}
			cy={annotation.anchorY}
			r={annotation.isSelected ? annotation.radius + 1.6 : annotation.radius + 0.2}
			class="event-star"
			style="--event-color: {annotation.color}"
			onclick={() => onSelectEvent(annotation.event)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectEvent(annotation.event)}
		/>

		{#if annotation.drawLabel}
			<text
				x={annotation.x}
				y={annotation.labelY}
				text-anchor="middle"
				class="event-label"
				class:selected={annotation.isSelected}
			>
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

	.night {
		fill: transparent;
	}

	.grid-line {
		stroke: rgba(147, 197, 253, 0.14);
		stroke-width: 0.8;
	}

	.tick-label,
	.segment-label,
	.split-label,
	.event-label {
		font-family: var(--font-ui);
		fill: rgba(226, 232, 240, 0.9);
	}

	.tick-label,
	.segment-label,
	.split-label,
	.event-label {
		font-size: 10px;
	}

	.segment-label {
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.constellation-link {
		fill: none;
		filter: drop-shadow(0 0 6px color-mix(in srgb, currentColor 12%, transparent));
	}

	.split-hit {
		fill: transparent;
		cursor: pointer;
	}

	.split-star {
		fill: var(--split-color);
		opacity: 0.92;
		filter: drop-shadow(0 0 8px color-mix(in srgb, var(--split-color) 45%, transparent));
	}

	.star-ray {
		stroke: var(--split-color);
		stroke-width: 1;
		opacity: 0.58;
	}

	.event-stem {
		stroke: var(--event-color);
		stroke-width: 1;
		opacity: 0.52;
	}

	.event-star {
		fill: var(--event-color);
		stroke: rgba(241, 245, 249, 0.72);
		stroke-width: 1.1;
		cursor: pointer;
		filter: drop-shadow(0 0 8px color-mix(in srgb, var(--event-color) 42%, transparent));
	}

	.event-label.selected {
		fill: white;
		font-weight: 700;
	}
</style>
