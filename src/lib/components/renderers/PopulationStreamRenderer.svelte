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
		return Math.min(34, 10 + segment.traditionCount * 2.6 + (segment.isFocus ? 4 : 0));
	}

	function splitColor(marker: TimelineSemanticModel['splitMarkers'][number]): string {
		if (splitEmphasis === 'topic-first' && marker.primaryTopic) {
			return DOCTRINE_TOPIC_INFO[marker.primaryTopic].color;
		}
		return '#8fb7cf';
	}

	function capsuleWidth(text: string): number {
		return Math.max(52, Math.min(200, text.length * 6.4 + 14));
	}
</script>

<svg {width} {height}>
	<rect
		x={model.bounds.plotLeft}
		y={model.bounds.chartTop}
		width={model.bounds.plotWidth}
		height={model.bounds.chartHeight}
		class="stream-bed"
		rx="18"
	/>

	{#each model.eraRegions as region}
		<rect
			x={region.x}
			y={model.bounds.chartTop}
			width={region.w}
			height={model.bounds.chartHeight}
			fill={region.color}
			opacity="0.08"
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
		<text x={tick.x} y={model.bounds.chartBottom + 16} text-anchor="middle" class="tick-label">
			{yearLabel(tick.year)}
		</text>
	{/each}

	{#each model.segments as segment}
		<path
			d={describeRibbonPath(segment.x1, segment.x2, segment.y, segment.parentY, ribbonWidth(segment))}
			fill={segment.color}
			opacity={segment.isFocus ? 0.92 : segment.traditionCount === 1 ? 0.8 : 0.68}
			class="stream-ribbon"
			class:is-focus={segment.isFocus}
		/>
		<path
			d={describeRibbonPath(segment.x1, segment.x2, segment.y, segment.parentY, Math.max(3, ribbonWidth(segment) - 7))}
			fill="none"
			stroke="rgba(255,255,255,0.18)"
			stroke-width="1.1"
			opacity={segment.isFocus ? 0.7 : 0.45}
		/>

		{#if segment.showLabel}
			<text
				x={segment.labelX}
				y={segment.y + 4}
				text-anchor="middle"
				class="stream-label"
				class:is-focus={segment.isFocus}
			>
				{segment.label}
			</text>
		{/if}
	{/each}

	{#each model.splitMarkers as marker}
		{#each marker.childYs as childY}
			<line
				x1={marker.x}
				y1={marker.parentY}
				x2={marker.x + 10}
				y2={childY}
				class="split-fan"
				style="--split-color: {splitColor(marker)}"
			/>
		{/each}
		<circle
			cx={marker.x}
			cy={marker.parentY}
			r={marker.isSelected ? 10 : 8}
			class="split-hit"
			onclick={() => onSelectSplit(marker.split)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectSplit(marker.split)}
		/>
		<circle
			cx={marker.x}
			cy={marker.parentY}
			r={marker.isSelected ? 5.6 : 4.3}
			class="split-node"
			style="--split-color: {splitColor(marker)}"
		/>
		{#if marker.showLabel}
			<text x={marker.x + 12} y={marker.labelY} class="split-label">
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
			opacity={annotation.drawLabel ? 0.7 : 0.35}
		/>
		<circle
			cx={annotation.x}
			cy={annotation.anchorY}
			r={annotation.isSelected ? annotation.radius + 1.5 : annotation.radius}
			class="event-dot"
			style="--event-color: {annotation.color}"
			onclick={() => onSelectEvent(annotation.event)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectEvent(annotation.event)}
		/>

		{#if annotation.drawLabel}
			<rect
				x={annotation.x - capsuleWidth(annotation.labelText) / 2}
				y={annotation.labelY - 11}
				width={capsuleWidth(annotation.labelText)}
				height="18"
				rx="9"
				class="event-capsule"
			/>
			<text
				x={annotation.x}
				y={annotation.labelY + 2}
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

	.stream-bed {
		fill: rgba(255, 255, 255, 0.03);
		stroke: rgba(255, 255, 255, 0.08);
		stroke-width: 1;
	}

	.grid-line {
		stroke: rgba(196, 230, 243, 0.16);
		stroke-width: 0.8;
	}

	.tick-label {
		font-family: var(--font-ui);
		font-size: 10px;
		fill: rgba(226, 232, 240, 0.84);
	}

	.stream-ribbon {
		stroke: rgba(255, 255, 255, 0.08);
		stroke-width: 1;
		transition: opacity 0.18s ease;
	}

	.stream-ribbon.is-focus {
		filter: drop-shadow(0 0 10px color-mix(in srgb, var(--color-accent) 22%, transparent));
	}

	.stream-label {
		font-family: var(--font-ui);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		fill: rgba(255, 255, 255, 0.88);
		pointer-events: none;
	}

	.stream-label.is-focus {
		fill: white;
	}

	.split-fan {
		stroke: var(--split-color);
		stroke-width: 1.4;
		opacity: 0.6;
	}

	.split-hit {
		fill: transparent;
		cursor: pointer;
	}

	.split-node {
		fill: var(--split-color);
		stroke: rgba(255, 255, 255, 0.36);
		stroke-width: 1;
	}

	.split-label {
		font-family: var(--font-ui);
		font-size: 10px;
		fill: rgba(226, 232, 240, 0.9);
	}

	.event-stem {
		stroke: var(--event-color);
		stroke-width: 1;
	}

	.event-dot {
		fill: var(--event-color);
		stroke: rgba(255, 255, 255, 0.72);
		stroke-width: 1.2;
		cursor: pointer;
	}

	.event-capsule {
		fill: rgba(8, 17, 31, 0.7);
		stroke: rgba(255, 255, 255, 0.12);
		stroke-width: 1;
	}

	.event-label {
		font-family: var(--font-ui);
		font-size: 10px;
		fill: rgba(241, 245, 249, 0.92);
	}

	.event-label.selected {
		font-weight: 700;
		fill: white;
	}
</style>
