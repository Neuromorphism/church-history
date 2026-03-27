<script lang="ts">
	import { onMount } from 'svelte';
	import {
		developerTopologyVisualizationStyle,
		doctrineReference,
		selectedEvent,
		selectedGeographyLens,
		selectedSplit,
		selectedTradition,
		splits,
		traditions
	} from '$lib/stores';
	import { buildMainVisualizationModel } from '$lib/main-visualization';
	import { DEVELOPER_TOPOLOGY_VISUALIZATION_INFO } from '$lib/types';

	interface CanvasNode {
		id: string;
		label: string;
		x: number;
		y: number;
		radius: number;
		color: string;
		kind: 'tradition' | 'split' | 'topic';
		isSelected: boolean;
		subtitle?: string;
	}

	interface CanvasEdge {
		x1: number;
		y1: number;
		x2: number;
		y2: number;
		strength: number;
		isSelected: boolean;
		kind: 'split' | 'topic';
	}

	function radialPoint(cx: number, cy: number, radius: number, index: number, count: number) {
		const angle = -Math.PI / 2 + (Math.PI * 2 * index) / Math.max(count, 1);
		return {
			x: cx + Math.cos(angle) * radius,
			y: cy + Math.sin(angle) * radius
		};
	}

	function selectTradition(traditionId: string) {
		$selectedTradition = $selectedTradition === traditionId ? null : traditionId;
		$selectedEvent = null;
	}

	function openSplit(splitId: string) {
		const split = splitMap.get(splitId) ?? null;
		if (!split) return;
		$selectedEvent = null;
		$selectedSplit = split;
	}

	let container: HTMLDivElement;
	let width = $state(1200);
	let height = $state(600);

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
		buildMainVisualizationModel(
			$doctrineReference,
			$traditions,
			$splits,
			$selectedTradition,
			$selectedGeographyLens
		)
	);
	let splitMap = $derived(new Map($splits.map((split) => [split.id, split])));
	let sortedTraditions = $derived(
		[...model.traditions].sort(
			(left, right) =>
				left.lineageRootLabel.localeCompare(right.lineageRootLabel) ||
				left.tradition.start_year - right.tradition.start_year
		)
	);
	let topologyNodes = $derived.by(() => {
		const cx = width / 2;
		const cy = height / 2 + 18;
		const outerRadius = Math.min(width, height) * 0.36;
		const innerRadius = Math.min(width, height) * 0.19;
		const traditionNodes = sortedTraditions.map((tradition, index) => {
			const point = radialPoint(cx, cy, outerRadius, index, sortedTraditions.length);
			return {
				id: tradition.tradition.id,
				label: tradition.tradition.short_name,
				x: point.x,
				y: point.y,
				radius: 10 + tradition.doctrineCoverage * 6,
				color: tradition.tradition.color,
				kind: 'tradition',
				isSelected: $selectedTradition === tradition.tradition.id,
				subtitle: tradition.lineageRootLabel
			} satisfies CanvasNode;
		});

		if ($developerTopologyVisualizationStyle === 'topic-web') {
			const topicNodes = model.topicColumns.map((topic, index) => {
				const point = radialPoint(cx, cy, innerRadius, index, model.topicColumns.length);
				return {
					id: topic.id,
					label: topic.label,
					x: point.x,
					y: point.y,
					radius: 12,
					color: topic.color,
					kind: 'topic',
					isSelected: false
				} satisfies CanvasNode;
			});
			const nodeMap = new Map([...traditionNodes, ...topicNodes].map((node) => [node.id, node]));
			const edges = model.topicEdges
				.filter((edge) => edge.weight > 0.08)
				.map((edge) => {
					const source = nodeMap.get(edge.traditionId);
					const target = nodeMap.get(edge.topicId);
					if (!source || !target) return null;
					return {
						x1: source.x,
						y1: source.y,
						x2: target.x,
						y2: target.y,
						strength: edge.weight,
						isSelected: source.isSelected,
						kind: 'topic'
					} satisfies CanvasEdge;
				})
				.filter(Boolean) as CanvasEdge[];

			return { outerNodes: traditionNodes, innerNodes: topicNodes, edges };
		}

		const splitNodes = model.splitColumns.map((split, index) => {
			const point = radialPoint(cx, cy, innerRadius, index, model.splitColumns.length);
			return {
				id: split.id,
				label: split.title,
				x: point.x,
				y: point.y,
				radius: 11,
				color: '#c08457',
				kind: 'split',
				isSelected: $selectedSplit?.id === split.id,
				subtitle: `${split.year}`
			} satisfies CanvasNode;
		});
		const nodeMap = new Map([...traditionNodes, ...splitNodes].map((node) => [node.id, node]));
		const edges = model.splitEdges.map((edge) => {
			const source = nodeMap.get(edge.traditionId);
			const target = nodeMap.get(edge.splitId);
			if (!source || !target) return null;
			return {
				x1: source.x,
				y1: source.y,
				x2: target.x,
				y2: target.y,
				strength: edge.weight,
				isSelected: source.isSelected || target.isSelected,
				kind: 'split'
			} satisfies CanvasEdge;
		}).filter(Boolean) as CanvasEdge[];

		return { outerNodes: traditionNodes, innerNodes: splitNodes, edges };
	});
</script>

<div class="topology-shell" bind:this={container}>
	<div class="topology-hud">
		<div>
			<div class="kicker">Main Visualization · Topology</div>
			<h2>{DEVELOPER_TOPOLOGY_VISUALIZATION_INFO[$developerTopologyVisualizationStyle].label}</h2>
		</div>
		<p>{DEVELOPER_TOPOLOGY_VISUALIZATION_INFO[$developerTopologyVisualizationStyle].note}</p>
	</div>

	<svg class="topology-canvas" viewBox={`0 0 ${width} ${height}`} aria-label="Church tradition topology visualization">
		<circle cx={width / 2} cy={height / 2 + 18} r={Math.min(width, height) * 0.19 + 28} class="inner-ring" />
		<circle cx={width / 2} cy={height / 2 + 18} r={Math.min(width, height) * 0.36 + 18} class="outer-ring" />

		{#each topologyNodes.edges as edge}
			<line
				x1={edge.x1}
				y1={edge.y1}
				x2={edge.x2}
				y2={edge.y2}
				class="topology-edge"
				class:is-selected={edge.isSelected}
				data-kind={edge.kind}
				style={`--edge-strength:${Math.max(0.18, edge.strength)};`}
			/>
		{/each}

		{#each topologyNodes.innerNodes as node}
			<g>
				<circle cx={node.x} cy={node.y} r={node.radius} class="inner-node" style={`--node-color:${node.color};`} />
				<text x={node.x} y={node.y + node.radius + 14} text-anchor="middle" class="inner-label">
					{node.kind === 'split' ? node.subtitle : node.label}
				</text>
			</g>
		{/each}

		{#each topologyNodes.outerNodes as node}
			<g class:is-selected={node.isSelected}>
				<circle cx={node.x} cy={node.y} r={node.radius} class="outer-node" style={`--node-color:${node.color};`} />
				<text x={node.x} y={node.y + node.radius + 15} text-anchor="middle" class="outer-label">{node.label}</text>
			</g>
		{/each}
	</svg>

	<div class="hit-layer" aria-hidden="true">
		{#each topologyNodes.outerNodes as node}
			<button
				class="node-hit"
				class:is-selected={node.isSelected}
				style={`left:${node.x - 18}px; top:${node.y - 18}px; width:36px; height:36px;`}
				onclick={() => selectTradition(node.id)}
				aria-label={`Focus ${node.label}`}
			></button>
		{/each}

		{#if $developerTopologyVisualizationStyle === 'split-web'}
			{#each topologyNodes.innerNodes as node}
				<button
					class="node-hit split-hit"
					style={`left:${node.x - 16}px; top:${node.y - 16}px; width:32px; height:32px;`}
					onclick={() => openSplit(node.id)}
					aria-label={`Inspect ${node.label}`}
				></button>
			{/each}
		{/if}
	</div>
</div>

<style>
	.topology-shell {
		position: relative;
		flex: 1;
		min-width: 0;
		background:
			radial-gradient(circle at center, color-mix(in srgb, #f5efe2 72%, transparent), transparent 42%),
			linear-gradient(180deg, color-mix(in srgb, var(--color-bg-secondary) 80%, #f3efe7), var(--color-bg));
		overflow: hidden;
	}

	.topology-hud {
		position: absolute;
		top: 0.9rem;
		left: 1rem;
		z-index: 3;
		max-width: min(32rem, 48vw);
		padding: 0.9rem 1rem;
		border-radius: 18px;
		background: color-mix(in srgb, var(--color-bg-card) 86%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-border) 76%, #c08457);
		backdrop-filter: blur(12px);
	}

	.kicker,
	.inner-label {
		font-family: var(--font-ui);
	}

	.kicker {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--color-accent);
		margin-bottom: 0.2rem;
	}

	.topology-hud h2 {
		font-size: 1rem;
		margin-bottom: 0.2rem;
	}

	.topology-hud p {
		font-size: 0.88rem;
		line-height: 1.55;
		color: var(--color-text-secondary);
	}

	.topology-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.inner-ring,
	.outer-ring {
		fill: none;
		stroke: color-mix(in srgb, var(--color-border) 56%, #c08457);
		stroke-width: 1;
		stroke-dasharray: 4 6;
	}

	.topology-edge {
		stroke: color-mix(in srgb, var(--color-text-muted) 45%, transparent);
		stroke-opacity: var(--edge-strength);
		stroke-width: 1.4;
	}

	.topology-edge[data-kind='split'] {
		stroke: color-mix(in srgb, #c08457 62%, var(--color-text-muted));
	}

	.topology-edge[data-kind='topic'] {
		stroke: color-mix(in srgb, var(--color-accent) 46%, var(--color-text-muted));
	}

	.topology-edge.is-selected {
		stroke-opacity: 1;
		stroke-width: 2.2;
	}

	.inner-node,
	.outer-node {
		stroke-width: 1.5;
	}

	.inner-node {
		fill: color-mix(in srgb, var(--node-color) 22%, var(--color-bg-card));
		stroke: color-mix(in srgb, var(--node-color) 58%, white);
	}

	.outer-node {
		fill: color-mix(in srgb, var(--node-color) 88%, white 12%);
		stroke: color-mix(in srgb, var(--node-color) 72%, white);
	}

	g.is-selected .outer-node {
		stroke-width: 3;
		filter: drop-shadow(0 0 10px color-mix(in srgb, var(--node-color) 28%, transparent));
	}

	.inner-label,
	.outer-label {
		font-size: 0.7rem;
		fill: var(--color-text);
		pointer-events: none;
	}

	.hit-layer {
		position: absolute;
		inset: 0;
		z-index: 2;
	}

	.node-hit {
		position: absolute;
		border: none;
		border-radius: 999px;
		background: transparent;
		cursor: pointer;
	}

	.node-hit.is-selected {
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent) 68%, transparent);
	}

	@media (max-width: 960px) {
		.topology-hud {
			max-width: calc(100% - 2rem);
		}
	}
</style>
