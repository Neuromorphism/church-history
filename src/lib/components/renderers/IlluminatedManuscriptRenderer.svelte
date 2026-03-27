<script lang="ts">
	import { DOCTRINE_TOPIC_INFO } from '$lib/types';
	import type { ChurchEvent, DeveloperSplitEmphasis, Split } from '$lib/types';
	import { describeLinePath, describeRibbonPath, yearLabel } from '$lib/timeline/geometry';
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
		return segment.isFocus ? 26 : segment.traditionCount === 1 ? 16 : 22;
	}

	function splitColor(marker: TimelineSemanticModel['splitMarkers'][number]): string {
		if (splitEmphasis === 'topic-first' && marker.primaryTopic) {
			return DOCTRINE_TOPIC_INFO[marker.primaryTopic].color;
		}
		return '#d4a857';
	}

	function labelWidth(text: string): number {
		return Math.max(68, Math.min(220, text.length * 6.1 + 20));
	}
</script>

<svg {width} {height}>
	<rect x="0" y="0" width={width} height={height} class="vellum" />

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
			d={describeRibbonPath(segment.x1, segment.x2, segment.y, segment.parentY, ribbonWidth(segment))}
			fill={segment.color}
			opacity={segment.isFocus ? 0.86 : 0.72}
			class="ribbon-fill"
		/>
		<path
			d={describeLinePath(segment.x1, segment.x2, segment.y, segment.parentY)}
			stroke="#f5d58a"
			stroke-width={Math.max(2.2, ribbonWidth(segment) * 0.18)}
			stroke-linecap="round"
			stroke-linejoin="round"
			opacity={segment.isFocus ? 0.7 : 0.42}
			class="ribbon-spine"
		/>
		<path
			d={describeRibbonPath(segment.x1, segment.x2, segment.y, segment.parentY, ribbonWidth(segment))}
			fill="none"
			stroke="rgba(118, 82, 29, 0.28)"
			stroke-width="1.1"
		/>

		{#if segment.showLabel}
			<text x={segment.labelX} y={segment.y + 4} text-anchor="middle" class="segment-label">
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
			r={marker.isSelected ? 7 : 5.5}
			class="medallion"
			style="--split-color: {splitColor(marker)}"
		/>
		<circle
			cx={marker.x}
			cy={marker.parentY}
			r={marker.isSelected ? 3.1 : 2.4}
			class="medallion-core"
			style="--split-color: {splitColor(marker)}"
		/>
		{#if marker.showLabel}
			<path
				d={`M ${marker.x + 10} ${marker.labelY - 8} L ${marker.x + 16} ${marker.labelY} L ${marker.x + 10} ${marker.labelY + 8} Z`}
				class="label-pointer"
			/>
			<rect
				x={marker.x + 16}
				y={marker.labelY - 10}
				width={Math.max(94, marker.title.length * 5.8 + 42)}
				height="18"
				class="split-banner"
			/>
			<text x={marker.x + 24} y={marker.labelY + 2} class="split-label">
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
			r={annotation.isSelected ? annotation.radius + 1.4 : annotation.radius}
			class="event-dot"
			style="--event-color: {annotation.color}"
			onclick={() => onSelectEvent(annotation.event)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectEvent(annotation.event)}
		/>

		{#if annotation.drawLabel}
			<rect
				x={annotation.x - labelWidth(annotation.labelText) / 2}
				y={annotation.labelY - 12}
				width={labelWidth(annotation.labelText)}
				height="20"
				class="event-banner"
			/>
			<text x={annotation.x} y={annotation.labelY + 2} text-anchor="middle" class="event-label">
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

	.vellum {
		fill: #f4e7c7;
	}

	.grid-line {
		stroke: rgba(136, 102, 48, 0.16);
		stroke-width: 0.8;
	}

	.tick-label,
	.segment-label,
	.split-label,
	.event-label {
		font-family: var(--font-ui);
		fill: rgba(94, 67, 23, 0.92);
	}

	.tick-label {
		font-size: 10px;
	}

	.segment-label {
		font-size: 10px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.ribbon-fill {
		filter: drop-shadow(0 2px 3px rgba(94, 67, 23, 0.1));
	}

	.ribbon-spine {
		filter: drop-shadow(0 0 3px rgba(245, 213, 138, 0.22));
	}

	.split-hit {
		fill: transparent;
		cursor: pointer;
	}

	.medallion {
		fill: color-mix(in srgb, var(--split-color) 50%, #f8deb0);
		stroke: rgba(122, 83, 31, 0.42);
		stroke-width: 1.1;
	}

	.medallion-core {
		fill: color-mix(in srgb, var(--split-color) 72%, #fff8df);
	}

	.split-banner,
	.event-banner {
		fill: rgba(255, 244, 215, 0.92);
		stroke: rgba(136, 102, 48, 0.24);
		stroke-width: 1;
		rx: 4;
	}

	.label-pointer {
		fill: rgba(255, 244, 215, 0.92);
		stroke: rgba(136, 102, 48, 0.24);
		stroke-width: 1;
	}

	.split-label,
	.event-label {
		font-size: 9.7px;
	}

	.event-stem {
		stroke: color-mix(in srgb, var(--event-color) 65%, #a37434);
		stroke-width: 1;
		opacity: 0.72;
	}

	.event-dot {
		fill: color-mix(in srgb, var(--event-color) 70%, #f4c96d);
		stroke: rgba(94, 67, 23, 0.35);
		stroke-width: 1.1;
		cursor: pointer;
	}
</style>
