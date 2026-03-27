<script lang="ts">
	import { onMount } from 'svelte';
	import {
		developerClusterVisualizationStyle,
		doctrineReference,
		selectedEvent,
		selectedGeographyLens,
		selectedSplit,
		selectedTradition,
		splits,
		traditions
	} from '$lib/stores';
	import { buildMainVisualizationModel, type MainVisualizationClusterGroup } from '$lib/main-visualization';
	import {
		DEVELOPER_CLUSTER_VISUALIZATION_INFO,
		DOCTRINE_TOPIC_INFO,
		type DoctrineTopic
	} from '$lib/types';

	interface LayoutPanel {
		id: string;
		label: string;
		note: string;
		x: number;
		y: number;
		width: number;
		height: number;
		dominantTopicIds: DoctrineTopic[];
	}

	interface LayoutNode {
		id: string;
		clusterId: string;
		label: string;
		x: number;
		y: number;
		radius: number;
		color: string;
		isSelected: boolean;
		dominantTopicIds: DoctrineTopic[];
		startYear: number;
	}

	interface LayoutEdge {
		x1: number;
		y1: number;
		x2: number;
		y2: number;
		score: number;
		isSelected: boolean;
	}

	interface ClusterLayout {
		panels: LayoutPanel[];
		nodes: LayoutNode[];
		edges: LayoutEdge[];
	}

	let container: HTMLDivElement;
	let width = $state(1200);
	let height = $state(600);

	function clamp(value: number, min: number, max: number) {
		return Math.min(max, Math.max(min, value));
	}

	function selectTradition(traditionId: string) {
		$selectedTradition = $selectedTradition === traditionId ? null : traditionId;
		$selectedEvent = null;
		$selectedSplit = null;
	}

	function bandedLayout(groups: MainVisualizationClusterGroup[], mode: 'lineage' | 'emergence') {
		const nodeMap = new Map(model.traditions.map((entry) => [entry.tradition.id, entry]));
		const marginX = 42;
		const marginY = 72;
		const panelGap = 18;
		const panelWidth =
			groups.length > 0
				? (width - marginX * 2 - panelGap * Math.max(groups.length - 1, 0)) / groups.length
				: width - marginX * 2;
		const panels: LayoutPanel[] = [];
		const nodes: LayoutNode[] = [];

		groups.forEach((group, groupIndex) => {
			const x = marginX + groupIndex * (panelWidth + panelGap);
			const y = marginY;
			const groupNodes = group.traditionIds
				.map((traditionId) => nodeMap.get(traditionId))
				.filter((entry): entry is (typeof model.traditions)[number] => Boolean(entry))
				.sort((left, right) => left.tradition.start_year - right.tradition.start_year);
			const cols = Math.max(1, Math.min(2, Math.ceil(Math.sqrt(groupNodes.length / 2))));
			const rows = Math.max(1, Math.ceil(groupNodes.length / cols));
			const innerWidth = panelWidth - 24;
			const innerHeight = Math.max(160, height - marginY - 42);
			const cellWidth = innerWidth / cols;
			const cellHeight = Math.min(68, (innerHeight - 48) / rows);

			panels.push({
				id: group.id,
				label: group.label,
				note: group.note,
				x,
				y,
				width: panelWidth,
				height: height - marginY - 22,
				dominantTopicIds: group.dominantTopicIds
			});

			groupNodes.forEach((tradition, nodeIndex) => {
				const column = nodeIndex % cols;
				const row = Math.floor(nodeIndex / cols);
				const jitter = mode === 'emergence' ? ((nodeIndex % 2) - 0.5) * 10 : 0;

				nodes.push({
					id: tradition.tradition.id,
					clusterId: group.id,
					label: tradition.tradition.short_name,
					x: x + 18 + cellWidth * column + cellWidth / 2,
					y: y + 70 + cellHeight * row + jitter,
					radius: 12 + tradition.doctrineCoverage * 4 + clamp(tradition.branchCount, 0, 4) * 0.55,
					color: tradition.tradition.color,
					isSelected: $selectedTradition === tradition.tradition.id,
					dominantTopicIds: tradition.dominantTopicIds,
					startYear: tradition.tradition.start_year
				});
			});
		});

		return { panels, nodes, edges: [] } satisfies ClusterLayout;
	}

	function islandLayout(groups: MainVisualizationClusterGroup[]) {
		const nodeMap = new Map(model.traditions.map((entry) => [entry.tradition.id, entry]));
		const panels: LayoutPanel[] = [];
		const nodes: LayoutNode[] = [];
		const marginX = 70;
		const marginY = 84;
		const cols = Math.max(2, Math.ceil(Math.sqrt(groups.length)));
		const rows = Math.max(1, Math.ceil(groups.length / cols));
		const cellWidth = (width - marginX * 2) / cols;
		const cellHeight = (height - marginY * 2) / rows;

		groups.forEach((group, groupIndex) => {
			const col = groupIndex % cols;
			const row = Math.floor(groupIndex / cols);
			const centerX = marginX + cellWidth * col + cellWidth / 2;
			const centerY = marginY + cellHeight * row + cellHeight / 2;
			const radius = Math.min(cellWidth, cellHeight) * 0.26;
			const groupNodes = group.traditionIds
				.map((traditionId) => nodeMap.get(traditionId))
				.filter((entry): entry is (typeof model.traditions)[number] => Boolean(entry))
				.sort((left, right) => right.doctrineCoverage - left.doctrineCoverage);

			panels.push({
				id: group.id,
				label: group.label,
				note: group.note,
				x: centerX - radius - 26,
				y: centerY - radius - 42,
				width: radius * 2 + 52,
				height: radius * 2 + 84,
				dominantTopicIds: group.dominantTopicIds
			});

			groupNodes.forEach((tradition, nodeIndex) => {
				const angle = (-Math.PI / 2) + (Math.PI * 2 * nodeIndex) / Math.max(groupNodes.length, 1);
				const nodeRadius = radius * (groupNodes.length > 1 ? 0.78 : 0);
				nodes.push({
					id: tradition.tradition.id,
					clusterId: group.id,
					label: tradition.tradition.short_name,
					x: centerX + Math.cos(angle) * nodeRadius,
					y: centerY + Math.sin(angle) * nodeRadius,
					radius: 12 + tradition.doctrineCoverage * 6,
					color: tradition.tradition.color,
					isSelected: $selectedTradition === tradition.tradition.id,
					dominantTopicIds: tradition.dominantTopicIds,
					startYear: tradition.tradition.start_year
				});
			});
		});

		const nodePositions = new Map(nodes.map((entry) => [entry.id, entry]));
		const edges = model.similarityEdges
			.filter((edge) => {
				const source = nodePositions.get(edge.sourceId);
				const target = nodePositions.get(edge.targetId);
				if (!source || !target) return false;
				return source.clusterId === target.clusterId || source.isSelected || target.isSelected;
			})
			.map((edge) => {
				const source = nodePositions.get(edge.sourceId)!;
				const target = nodePositions.get(edge.targetId)!;
				return {
					x1: source.x,
					y1: source.y,
					x2: target.x,
					y2: target.y,
					score: edge.score,
					isSelected: source.isSelected || target.isSelected
				} satisfies LayoutEdge;
			});

		return { panels, nodes, edges } satisfies ClusterLayout;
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
		buildMainVisualizationModel(
			$doctrineReference,
			$traditions,
			$splits,
			$selectedTradition,
			$selectedGeographyLens
		)
	);
	let activeLayout = $derived.by(() => {
		if ($developerClusterVisualizationStyle === 'doctrine-similarity') {
			return islandLayout(model.semanticClusters);
		}

		if ($developerClusterVisualizationStyle === 'emergence-waves') {
			return bandedLayout(model.emergenceClusters, 'emergence');
		}

		return bandedLayout(model.lineageClusters, 'lineage');
	});
</script>

<div class="cluster-shell" bind:this={container}>
	<div class="cluster-hud">
		<div>
			<div class="kicker">Main Visualization · Cluster</div>
			<h2>{DEVELOPER_CLUSTER_VISUALIZATION_INFO[$developerClusterVisualizationStyle].label}</h2>
		</div>
		<p>{DEVELOPER_CLUSTER_VISUALIZATION_INFO[$developerClusterVisualizationStyle].note}</p>
	</div>

	<svg class="cluster-canvas" viewBox={`0 0 ${width} ${height}`} aria-label="Clustered church tradition visualization">
		{#each activeLayout.panels as panel}
			<g>
				{#if $developerClusterVisualizationStyle === 'doctrine-similarity'}
					<ellipse
						cx={panel.x + panel.width / 2}
						cy={panel.y + panel.height / 2 + 18}
						rx={panel.width / 2}
						ry={panel.height / 2}
						class="cluster-island"
					/>
				{:else}
					<rect x={panel.x} y={panel.y} width={panel.width} height={panel.height} rx="26" class="cluster-panel" />
				{/if}
				<text x={panel.x + 14} y={panel.y + 24} class="cluster-title">{panel.label}</text>
				<text x={panel.x + 14} y={panel.y + 44} class="cluster-note">{panel.note}</text>
				<text x={panel.x + 14} y={panel.y + panel.height - 12} class="cluster-topic-line">
					{panel.dominantTopicIds.map((topicId) => DOCTRINE_TOPIC_INFO[topicId].label).join(' · ')}
				</text>
			</g>
		{/each}

		{#each activeLayout.edges as edge}
			<line
				x1={edge.x1}
				y1={edge.y1}
				x2={edge.x2}
				y2={edge.y2}
				class="cluster-edge"
				class:is-selected={edge.isSelected}
				style={`--edge-opacity:${clamp(edge.score, 0.22, 0.88)};`}
			/>
		{/each}

		{#each activeLayout.nodes as node}
			<g class:is-selected={node.isSelected}>
				<circle cx={node.x} cy={node.y} r={node.radius} class="cluster-node" style={`--node-color:${node.color};`} />
				<text x={node.x} y={node.y + node.radius + 15} text-anchor="middle" class="node-label">{node.label}</text>
				<text x={node.x} y={node.y - node.radius - 8} text-anchor="middle" class="node-meta">{node.startYear}</text>
			</g>
		{/each}
	</svg>

	<div class="hit-layer" aria-hidden="true">
		{#each activeLayout.nodes as node}
			<button
				class="tradition-hit"
				class:is-selected={node.isSelected}
				style={`left:${node.x - 18}px; top:${node.y - 18}px; width:36px; height:36px;`}
				onclick={() => selectTradition(node.id)}
				aria-label={`Focus ${node.label}`}
			></button>
		{/each}
	</div>
</div>

<style>
	.cluster-shell {
		position: relative;
		flex: 1;
		min-width: 0;
		background:
			radial-gradient(circle at top left, color-mix(in srgb, #c08457 14%, transparent), transparent 32%),
			linear-gradient(180deg, color-mix(in srgb, var(--color-bg-secondary) 85%, #f7f3ea), var(--color-bg));
		overflow: hidden;
	}

	.cluster-hud {
		position: absolute;
		top: 0.9rem;
		left: 1rem;
		z-index: 3;
		max-width: min(30rem, 46vw);
		padding: 0.9rem 1rem;
		border-radius: 18px;
		background: color-mix(in srgb, var(--color-bg-card) 86%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-border) 76%, #c08457);
		backdrop-filter: blur(12px);
	}

	.kicker,
	.cluster-title,
	.cluster-note,
	.cluster-topic-line,
	.node-meta {
		font-family: var(--font-ui);
	}

	.kicker {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--color-accent);
		margin-bottom: 0.2rem;
	}

	.cluster-hud h2 {
		font-size: 1rem;
		margin-bottom: 0.2rem;
	}

	.cluster-hud p {
		font-size: 0.88rem;
		line-height: 1.55;
		color: var(--color-text-secondary);
	}

	.cluster-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.cluster-panel,
	.cluster-island {
		fill: color-mix(in srgb, var(--color-bg-card) 84%, transparent);
		stroke: color-mix(in srgb, var(--color-border) 72%, #c08457);
		stroke-width: 1.1;
	}

	.cluster-island {
		fill: color-mix(in srgb, #f5efe2 86%, transparent);
	}

	.cluster-title {
		font-size: 0.82rem;
		font-weight: 700;
		fill: var(--color-text);
	}

	.cluster-note,
	.cluster-topic-line,
	.node-meta {
		font-size: 0.66rem;
		fill: var(--color-text-muted);
	}

	.cluster-edge {
		stroke: color-mix(in srgb, var(--color-text-muted) 56%, transparent);
		stroke-width: 1.3;
		stroke-opacity: var(--edge-opacity);
	}

	.cluster-edge.is-selected {
		stroke: color-mix(in srgb, var(--color-accent) 68%, #f59e0b);
		stroke-width: 2.1;
	}

	.cluster-node {
		fill: color-mix(in srgb, var(--node-color) 88%, white 12%);
		stroke: color-mix(in srgb, var(--node-color) 72%, white);
		stroke-width: 1.5;
	}

	g.is-selected .cluster-node {
		stroke: color-mix(in srgb, var(--node-color) 60%, white 40%);
		stroke-width: 3;
		filter: drop-shadow(0 0 10px color-mix(in srgb, var(--node-color) 26%, transparent));
	}

	.node-label {
		font-size: 0.72rem;
		fill: var(--color-text);
		pointer-events: none;
	}

	.hit-layer {
		position: absolute;
		inset: 0;
		z-index: 2;
	}

	.tradition-hit {
		position: absolute;
		border-radius: 999px;
		border: none;
		background: transparent;
		cursor: pointer;
	}

	.tradition-hit.is-selected {
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent) 68%, transparent);
	}

	@media (max-width: 960px) {
		.cluster-hud {
			max-width: calc(100% - 2rem);
		}
	}
</style>
