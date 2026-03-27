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
		return 'var(--color-accent)';
	}

	function splitLabel(marker: TimelineSemanticModel['splitMarkers'][number]): string {
		if (splitEmphasis === 'topic-first' && marker.primaryTopic) {
			return `${marker.title} · ${DOCTRINE_TOPIC_INFO[marker.primaryTopic].label}`;
		}
		return marker.title;
	}

	function splitNodeRadius(): number {
		return splitEmphasis === 'dramatic' ? 5.8 : splitEmphasis === 'topic-first' ? 5.1 : 4.5;
	}

	function splitHaloRadius(): number {
		return splitEmphasis === 'dramatic' ? 9 : 8;
	}
</script>

<svg {width} {height}>
	{#each model.eraRegions as region}
		<rect
			x={region.x}
			y={model.bounds.chartTop}
			width={region.w}
			height={model.bounds.chartBottom - model.bounds.chartTop}
			fill={region.color}
			opacity="0.06"
		/>
		{#if region.w > 84}
			<text
				x={region.x + region.w / 2}
				y={model.bounds.chartBottom - 10}
				text-anchor="middle"
				class="era-bg-label"
				fill={region.color}
				opacity="0.33"
			>
				{region.label}
			</text>
		{/if}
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
			stroke-width={segment.isFocus ? 24 : segment.traditionCount === 1 ? 18 : 20}
			stroke-linecap="round"
			stroke-linejoin="round"
			opacity={segment.isFocus ? 0.96 : segment.traditionCount === 1 ? 0.86 : 0.62}
			class="stream-band"
			class:is-focus={segment.isFocus}
		>
			<title>
				{segment.label} · {segment.traditions.join(', ')}
			</title>
		</path>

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
		<circle
			cx={marker.x}
			cy={marker.parentY}
			r={marker.isSelected ? splitHaloRadius() + 3 : splitHaloRadius() + 2}
			class="split-hit"
			onclick={() => onSelectSplit(marker.split)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectSplit(marker.split)}
		/>
		{#if marker.isSelected}
			<circle
				cx={marker.x}
				cy={marker.parentY}
				r={splitHaloRadius()}
				class="split-halo"
				style="--split-color: {splitColor(marker)}"
			/>
		{/if}
		<circle
			cx={marker.x}
			cy={marker.parentY}
			r={splitNodeRadius()}
			class="split-node"
			style="--split-color: {splitColor(marker)}"
		/>
		{#if marker.showLabel}
			<text
				x={marker.x + 8}
				y={marker.labelY}
				text-anchor="start"
				class="split-label"
				style="--split-color: {splitColor(marker)}"
			>
				{marker.year} · {splitLabel(marker)}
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
			r={annotation.radius}
			class="event-dot"
			class:selected={annotation.isSelected}
			style="--event-color: {annotation.color}"
			onclick={() => onSelectEvent(annotation.event)}
			role="button"
			tabindex="0"
			onkeydown={(event) => event.key === 'Enter' && onSelectEvent(annotation.event)}
		>
			<title>{annotation.event.title} ({annotation.event.year})</title>
		</circle>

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

	.grid-line {
		stroke: var(--color-border);
		stroke-width: 0.6;
		opacity: 0.6;
	}

	.tick-label {
		font-family: var(--font-ui);
		font-size: 10px;
		fill: var(--color-text-muted);
	}

	.era-bg-label {
		font-family: var(--font-display);
		font-size: 12px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}

	.stream-band {
		fill: none;
		transition: opacity 0.18s ease, stroke-width 0.18s ease;
	}

	.stream-band.is-focus {
		filter: drop-shadow(0 0 8px color-mix(in srgb, var(--color-accent) 18%, transparent));
	}

	.stream-label {
		font-family: var(--font-ui);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		fill: rgba(255, 255, 255, 0.88);
		pointer-events: none;
	}

	.stream-label.is-focus {
		fill: #fff;
	}

	.split-node {
		fill: var(--split-color, var(--color-accent));
		opacity: 0.92;
	}

	.split-hit {
		fill: transparent;
		cursor: pointer;
	}

	.split-halo {
		fill: color-mix(in srgb, var(--split-color, var(--color-accent)) 20%, transparent);
		stroke: var(--split-color, var(--color-accent));
		stroke-width: 1.5;
	}

	.split-label {
		font-family: var(--font-ui);
		font-size: 10px;
		fill: color-mix(in srgb, var(--split-color, var(--color-text-secondary)) 42%, var(--color-text-secondary));
	}

	.event-stem {
		stroke: var(--event-color);
		stroke-width: 1;
		opacity: 0.7;
	}

	.event-dot {
		fill: var(--event-color);
		stroke: var(--color-bg);
		stroke-width: 1.8;
		cursor: pointer;
	}

	.event-dot.selected {
		stroke: var(--color-accent);
		stroke-width: 2.4;
	}

	.event-label {
		font-family: var(--font-ui);
		font-size: 10px;
		fill: var(--color-text-secondary);
		cursor: pointer;
	}

	.event-label.selected {
		fill: var(--color-text);
		font-weight: 600;
	}
</style>
