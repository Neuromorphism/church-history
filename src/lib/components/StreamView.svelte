<script lang="ts">
	import { onMount } from 'svelte';
	import {
		splits,
		traditions,
		selectedTradition,
		streamTopology,
		viewStart,
		viewEnd
	} from '$lib/stores';
	import type { Split, Tradition } from '$lib/types';

	let container: HTMLDivElement;
	let width = $state(1200);
	let height = $state(200);

	let sortedSplits = $derived([...$splits].sort((a, b) => a.year - b.year));

	// Tradition lookup
	let traditionMap = $derived(
		new Map($traditions.map((t) => [t.id, t]))
	);

	let yearRange = $derived($viewEnd - $viewStart);

	function yearToX(year: number): number {
		return ((year - $viewStart) / yearRange) * width;
	}

	// Compute stream layout from topology
	interface RenderStream {
		pathId: string;
		traditions: string[];
		x1: number;
		x2: number;
		y: number;
		streamHeight: number;
		isMain: boolean;
		color: string;
		label: string;
		splitYear: number;
	}

	let renderStreams = $derived(computeRenderStreams());

	function computeRenderStreams(): RenderStream[] {
		const topology = $streamTopology;
		if (!topology.length) return [];

		const centerY = height / 2;
		const mainStreamHeight = 40;
		const branchStreamHeight = 16;
		const branchSpacing = 24;

		// Group segments by time period, determine which is main
		const results: RenderStream[] = [];

		// Track which offsets are used at each year position
		// to prevent overlapping side streams
		const usedOffsets = new Map<string, number>(); // pathId -> assigned offset

		// Sort: main streams first, then by start year
		const sorted = [...topology].sort((a, b) => {
			if (a.isMainStream !== b.isMainStream) return a.isMainStream ? -1 : 1;
			return a.startYear - b.startYear;
		});

		let branchIndex = 0;

		for (const seg of sorted) {
			const x1 = yearToX(Math.max(seg.startYear, $viewStart));
			const x2 = yearToX(Math.min(seg.endYear, $viewEnd));
			if (x2 <= x1) continue; // outside viewport

			const isMain = seg.isMainStream;

			// Determine offset for this stream
			let offset: number;
			if (isMain) {
				offset = 0;
			} else if (usedOffsets.has(seg.pathId)) {
				offset = usedOffsets.get(seg.pathId)!;
			} else {
				branchIndex++;
				offset = branchIndex % 2 === 1 ? branchIndex : -branchIndex;
				usedOffsets.set(seg.pathId, offset);
			}

			const sh = isMain ? mainStreamHeight : branchStreamHeight;
			const y = centerY + offset * branchSpacing;

			// Pick color: use first tradition's color, or blend
			let color = '#666';
			let label = seg.pathId;
			if ($selectedTradition && isMain) {
				const t = traditionMap.get($selectedTradition);
				if (t) {
					color = t.color;
					label = t.short_name;
				}
			} else if (seg.traditions.length === 1) {
				const t = traditionMap.get(seg.traditions[0]);
				if (t) {
					color = t.color;
					label = t.short_name;
				}
			} else if (seg.traditions.length > 0) {
				// Use the first tradition's color as representative
				const t = traditionMap.get(seg.traditions[0]);
				if (t) color = t.color;
				// Create a combined label
				const names = seg.traditions
					.map((id) => traditionMap.get(id)?.short_name ?? id)
					.slice(0, 3);
				label = names.join(', ');
				if (seg.traditions.length > 3) label += ` +${seg.traditions.length - 3}`;
			}

			results.push({
				pathId: seg.pathId,
				traditions: seg.traditions,
				x1,
				x2,
				y,
				streamHeight: sh,
				isMain,
				color,
				label,
				splitYear: seg.startYear
			});
		}

		return results;
	}

	// Find split markers visible in viewport
	let visibleSplitMarkers = $derived(
		sortedSplits
			.filter((s) => s.year >= $viewStart && s.year <= $viewEnd)
			.map((s) => ({
				split: s,
				x: yearToX(s.year)
			}))
	);

	function selectTradition(id: string) {
		$selectedTradition = $selectedTradition === id ? null : id;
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
</script>

<div class="stream-container" bind:this={container}>
	{#if !$selectedTradition}
		<div class="stream-prompt">
			Select a tradition to view its stream through history
		</div>
	{:else}
		<svg {width} {height}>
			<!-- Stream bands -->
			{#each renderStreams as stream}
				{@const halfH = stream.streamHeight / 2}
				{@const opacity = stream.isMain ? 0.6 : 0.3}
				{@const r = stream.isMain ? 6 : 3}

				<!-- Stream body with rounded ends -->
				<rect
					x={stream.x1}
					y={stream.y - halfH}
					width={Math.max(0, stream.x2 - stream.x1)}
					height={stream.streamHeight}
					fill={stream.color}
					{opacity}
					rx={r}
					ry={r}
				/>

				<!-- Stream label (only if wide enough) -->
				{#if stream.x2 - stream.x1 > 60}
					<text
						x={(stream.x1 + stream.x2) / 2}
						y={stream.y + (stream.isMain ? 4 : 3)}
						text-anchor="middle"
						class="stream-label"
						class:main-label={stream.isMain}
						fill={stream.isMain ? '#fff' : 'var(--color-text-secondary)'}
						font-size={stream.isMain ? '11px' : '8px'}
					>
						{stream.label}
					</text>
				{/if}
			{/each}

			<!-- Split markers -->
			{#each visibleSplitMarkers as marker}
				<line
					x1={marker.x}
					y1={0}
					x2={marker.x}
					y2={height}
					stroke="var(--color-accent-dim)"
					stroke-width="1"
					stroke-dasharray="4,4"
					opacity="0.5"
				/>
				<text
					x={marker.x + 4}
					y={12}
					class="split-label"
					fill="var(--color-text-muted)"
				>
					{marker.split.title} ({marker.split.year})
				</text>
			{/each}
		</svg>
	{/if}
</div>

<style>
	.stream-container {
		height: 140px;
		overflow: hidden;
		background: var(--color-bg);
		border-top: 1px solid var(--color-border);
		position: relative;
		flex-shrink: 0;
	}

	.stream-prompt {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		font-family: var(--font-ui);
		font-size: 0.8rem;
		color: var(--color-text-muted);
		font-style: italic;
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;
	}

	.stream-label {
		font-family: var(--font-ui);
		pointer-events: none;
	}

	.main-label {
		font-weight: 600;
	}

	.split-label {
		font-family: var(--font-ui);
		font-size: 9px;
	}
</style>
