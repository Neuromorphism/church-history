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
		path: string;
		score: number;
		isSelected: boolean;
	}

	interface BandedLayout {
		kind: 'banded';
		panels: LayoutPanel[];
		nodes: LayoutNode[];
		edges: LayoutEdge[];
	}

	interface SimilarityPanel extends LayoutPanel {
		count: number;
		isSelected: boolean;
	}

	interface SimilarityNode {
		id: string;
		clusterId: string;
		label: string;
		x: number;
		y: number;
		width: number;
		height: number;
		dotX: number;
		dotY: number;
		radius: number;
		color: string;
		isSelected: boolean;
		dominantTopicIds: DoctrineTopic[];
		startYear: number;
	}

	interface SimilarityLayout {
		kind: 'similarity';
		panels: SimilarityPanel[];
		nodes: SimilarityNode[];
		edges: LayoutEdge[];
	}

	type ClusterLayout = BandedLayout | SimilarityLayout;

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

	function bandedLayout(
		groups: MainVisualizationClusterGroup[],
		mode: 'lineage' | 'emergence'
	): BandedLayout {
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

		const edges: LayoutEdge[] = [];
		return { kind: 'banded', panels, nodes, edges };
	}

	function similarityPath(
		source: { dotX: number; dotY: number; clusterId: string },
		target: { dotX: number; dotY: number; clusterId: string }
	) {
		if (source.clusterId === target.clusterId) {
			const gutterX = Math.min(source.dotX, target.dotX) - 22;
			return `M ${source.dotX} ${source.dotY} C ${gutterX} ${source.dotY}, ${gutterX} ${target.dotY}, ${target.dotX} ${target.dotY}`;
		}

		const movingRight = source.dotX < target.dotX;
		const deltaX = Math.abs(target.dotX - source.dotX);
		const control = Math.max(42, deltaX * 0.28);
		return `M ${source.dotX} ${source.dotY} C ${source.dotX + (movingRight ? control : -control)} ${source.dotY}, ${target.dotX + (movingRight ? -control : control)} ${target.dotY}, ${target.dotX} ${target.dotY}`;
	}

	function doctrineSimilarityLayout(groups: MainVisualizationClusterGroup[]): SimilarityLayout {
		const nodeMap = new Map(model.traditions.map((entry) => [entry.tradition.id, entry]));
		const panels: SimilarityPanel[] = [];
		const nodes: SimilarityNode[] = [];
		const marginX = 34;
		const marginY = 96;
		const gapX = 18;
		const gapY = 18;
		const cols = width >= 1450 ? 3 : width >= 980 ? 2 : 1;
		const rows = Math.max(1, Math.ceil(groups.length / cols));
		const cellWidth = (width - marginX * 2 - gapX * Math.max(cols - 1, 0)) / cols;
		const cellHeight = (height - marginY - 26 - gapY * Math.max(rows - 1, 0)) / rows;

		groups.forEach((group, groupIndex) => {
			const col = groupIndex % cols;
			const row = Math.floor(groupIndex / cols);
			const x = marginX + col * (cellWidth + gapX);
			const y = marginY + row * (cellHeight + gapY);
			const groupNodes = group.traditionIds
				.map((traditionId) => nodeMap.get(traditionId))
				.filter((entry): entry is (typeof model.traditions)[number] => Boolean(entry))
				.sort((left, right) => {
					if (($selectedTradition === left.tradition.id ? 1 : 0) !== ($selectedTradition === right.tradition.id ? 1 : 0)) {
						return ($selectedTradition === right.tradition.id ? 1 : 0) - ($selectedTradition === left.tradition.id ? 1 : 0);
					}
					return left.tradition.short_name.localeCompare(right.tradition.short_name);
				});
			const dense = cellHeight < 270 || groupNodes.length > 5;
			const contentCols = dense && cellWidth > 320 ? 2 : 1;
			const innerX = x + 14;
			const innerY = y + 78;
			const innerWidth = cellWidth - 28;
			const innerHeight = Math.max(88, cellHeight - 112);
			const contentGapX = 10;
			const contentGapY = 8;
			const gridRows = Math.max(1, Math.ceil(groupNodes.length / contentCols));
			const cardWidth =
				contentCols === 1
					? innerWidth
					: (innerWidth - contentGapX * Math.max(contentCols - 1, 0)) / contentCols;
			const cardHeight = clamp(
				(innerHeight - contentGapY * Math.max(gridRows - 1, 0)) / gridRows,
				26,
				34
			);

			panels.push({
				id: group.id,
				label: group.label,
				note: group.note,
				x,
				y,
				width: cellWidth,
				height: cellHeight,
				dominantTopicIds: group.dominantTopicIds,
				count: groupNodes.length,
				isSelected: groupNodes.some((entry) => entry.tradition.id === $selectedTradition)
			});

			groupNodes.forEach((tradition, nodeIndex) => {
				const column = contentCols === 1 ? 0 : nodeIndex % contentCols;
				const gridRow = contentCols === 1 ? nodeIndex : Math.floor(nodeIndex / contentCols);
				const cardX = innerX + column * (cardWidth + contentGapX);
				const cardY = innerY + gridRow * (cardHeight + contentGapY);
				nodes.push({
					id: tradition.tradition.id,
					clusterId: group.id,
					label: tradition.tradition.short_name,
					x: cardX,
					y: cardY,
					width: cardWidth,
					height: cardHeight,
					dotX: cardX + 12,
					dotY: cardY + cardHeight / 2,
					radius: 4.5 + tradition.doctrineCoverage * 3.2 + Math.min(tradition.branchCount, 4) * 0.3,
					color: tradition.tradition.color,
					isSelected: $selectedTradition === tradition.tradition.id,
					dominantTopicIds: tradition.dominantTopicIds,
					startYear: tradition.tradition.start_year
				} satisfies SimilarityNode);
			});
		});

		const nodePositions = new Map(nodes.map((entry) => [entry.id, entry]));
		const edges = $selectedTradition
			? model.similarityEdges
					.filter(
						(edge) =>
							(edge.sourceId === $selectedTradition || edge.targetId === $selectedTradition) &&
							nodePositions.has(edge.sourceId) &&
							nodePositions.has(edge.targetId)
					)
					.sort((left, right) => right.score - left.score)
					.slice(0, 6)
					.map((edge) => {
						const source = nodePositions.get(edge.sourceId)!;
						const target = nodePositions.get(edge.targetId)!;
						return {
							path: similarityPath(source, target),
							score: edge.score,
							isSelected: true
						} satisfies LayoutEdge;
					})
			: [];

		return { kind: 'similarity', panels, nodes, edges };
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
	let activeLayout = $derived.by<ClusterLayout>(() => {
		if ($developerClusterVisualizationStyle === 'doctrine-similarity') {
			return doctrineSimilarityLayout(model.semanticClusters);
		}

		if ($developerClusterVisualizationStyle === 'emergence-waves') {
			return bandedLayout(model.emergenceClusters, 'emergence');
		}

		return bandedLayout(model.lineageClusters, 'lineage');
	});
	let similarityLayout = $derived(activeLayout.kind === 'similarity' ? activeLayout : null);
	let bandedLayoutState = $derived(activeLayout.kind === 'banded' ? activeLayout : null);
</script>

<div class="cluster-shell" bind:this={container}>
	<div class="cluster-hud">
		<div>
			<div class="kicker">Main Visualization · Cluster</div>
			<h2>{DEVELOPER_CLUSTER_VISUALIZATION_INFO[$developerClusterVisualizationStyle].label}</h2>
		</div>
		<p>{DEVELOPER_CLUSTER_VISUALIZATION_INFO[$developerClusterVisualizationStyle].note}</p>
		{#if $developerClusterVisualizationStyle === 'doctrine-similarity'}
			<p class="cluster-hint">
				{#if $selectedTradition}
					Showing strongest doctrine-neighbor links for {$selectedTradition}.
				{:else}
					Select a tradition to reveal its strongest doctrine-neighbor links.
				{/if}
			</p>
		{/if}
	</div>

	<svg class="cluster-canvas" viewBox={`0 0 ${width} ${height}`} aria-label="Clustered church tradition visualization">
		{#if similarityLayout}
			{#each similarityLayout.panels as panel}
				<g>
					<rect
						x={panel.x}
						y={panel.y}
						width={panel.width}
						height={panel.height}
						rx="24"
						class="cluster-panel similarity-panel"
						class:is-selected={panel.isSelected}
					/>
					<text x={panel.x + 14} y={panel.y + 24} class="cluster-title">{panel.label}</text>
					<text x={panel.x + 14} y={panel.y + 43} class="cluster-note">{panel.note}</text>
					<text x={panel.x + panel.width - 14} y={panel.y + 24} text-anchor="end" class="cluster-count">
						{panel.count} traditions
					</text>
					{#each panel.dominantTopicIds as topicId, topicIndex}
						<g transform={`translate(${panel.x + 14 + topicIndex * 90}, ${panel.y + 52})`}>
							<rect
								x="0"
								y="0"
								width="84"
								height="18"
								rx="9"
								class="topic-chip"
								style={`--chip-color:${DOCTRINE_TOPIC_INFO[topicId].color};`}
							/>
							<text x="42" y="12" text-anchor="middle" class="topic-chip-label">
								{DOCTRINE_TOPIC_INFO[topicId].label}
							</text>
						</g>
					{/each}
				</g>
			{/each}

			{#each similarityLayout.edges as edge}
				<path
					d={edge.path}
					class="cluster-edge"
					class:is-selected={edge.isSelected}
					style={`--edge-opacity:${clamp(edge.score, 0.18, 0.82)};`}
				/>
			{/each}

			{#each similarityLayout.nodes as node}
				<g class:is-selected={node.isSelected}>
					<rect
						x={node.x}
						y={node.y}
						width={node.width}
						height={node.height}
						rx="12"
						class="node-pill"
						style={`--node-color:${node.color};`}
					/>
					<circle cx={node.dotX} cy={node.dotY} r={node.radius} class="cluster-node" style={`--node-color:${node.color};`} />
					<text x={node.x + 26} y={node.y + node.height / 2 + 4} class="node-pill-label">{node.label}</text>
					<text x={node.x + node.width - 10} y={node.y + node.height / 2 + 4} text-anchor="end" class="node-pill-meta">
						{node.startYear}
					</text>
				</g>
			{/each}
		{:else if bandedLayoutState}
			{#each bandedLayoutState.panels as panel}
				<g>
					<rect x={panel.x} y={panel.y} width={panel.width} height={panel.height} rx="26" class="cluster-panel" />
					<text x={panel.x + 14} y={panel.y + 24} class="cluster-title">{panel.label}</text>
					<text x={panel.x + 14} y={panel.y + 44} class="cluster-note">{panel.note}</text>
					<text x={panel.x + 14} y={panel.y + panel.height - 12} class="cluster-topic-line">
						{panel.dominantTopicIds.map((topicId) => DOCTRINE_TOPIC_INFO[topicId].label).join(' · ')}
					</text>
				</g>
			{/each}

			{#each bandedLayoutState.edges as edge}
				<path
					d={edge.path}
					class="cluster-edge"
					class:is-selected={edge.isSelected}
					style={`--edge-opacity:${clamp(edge.score, 0.22, 0.88)};`}
				/>
			{/each}

			{#each bandedLayoutState.nodes as node}
				<g class:is-selected={node.isSelected}>
					<circle cx={node.x} cy={node.y} r={node.radius} class="cluster-node" style={`--node-color:${node.color};`} />
					<text x={node.x} y={node.y + node.radius + 15} text-anchor="middle" class="node-label">{node.label}</text>
					<text x={node.x} y={node.y - node.radius - 8} text-anchor="middle" class="node-meta">{node.startYear}</text>
				</g>
			{/each}
		{/if}
	</svg>

	<div class="hit-layer" aria-hidden="true">
		{#if similarityLayout}
			{#each similarityLayout.nodes as node}
				<button
					class="tradition-hit pill-hit"
					class:is-selected={node.isSelected}
					style={`left:${node.x}px; top:${node.y}px; width:${node.width}px; height:${node.height}px;`}
					onclick={() => selectTradition(node.id)}
					aria-label={`Focus ${node.label}`}
				></button>
			{/each}
		{:else if bandedLayoutState}
			{#each bandedLayoutState.nodes as node}
				<button
					class="tradition-hit"
					class:is-selected={node.isSelected}
					style={`left:${node.x - 18}px; top:${node.y - 18}px; width:36px; height:36px;`}
					onclick={() => selectTradition(node.id)}
					aria-label={`Focus ${node.label}`}
				></button>
			{/each}
		{/if}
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
	.cluster-count,
	.cluster-topic-line,
	.topic-chip-label,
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

	.cluster-hint {
		margin-top: 0.45rem;
		padding-top: 0.55rem;
		border-top: 1px solid color-mix(in srgb, var(--color-border) 54%, transparent);
		font-size: 0.75rem;
		color: var(--color-text-muted);
	}

	.cluster-canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.cluster-panel {
		fill: color-mix(in srgb, var(--color-bg-card) 84%, transparent);
		stroke: color-mix(in srgb, var(--color-border) 72%, #c08457);
		stroke-width: 1.1;
	}

	.similarity-panel {
		fill: color-mix(in srgb, #fbf7ef 92%, var(--color-bg-card));
		stroke: color-mix(in srgb, var(--color-border) 68%, #c08457 32%);
		filter: drop-shadow(0 12px 22px color-mix(in srgb, #2f2411 10%, transparent));
	}

	.similarity-panel.is-selected {
		stroke: color-mix(in srgb, var(--color-accent) 62%, #f59e0b);
		stroke-width: 1.8;
		filter:
			drop-shadow(0 12px 22px color-mix(in srgb, #2f2411 10%, transparent))
			drop-shadow(0 0 0.4rem color-mix(in srgb, var(--color-accent) 18%, transparent));
	}

	.cluster-title {
		font-size: 0.84rem;
		font-weight: 700;
		fill: var(--color-text);
	}

	.cluster-note,
	.cluster-count,
	.cluster-topic-line,
	.node-meta {
		font-size: 0.66rem;
		fill: var(--color-text-muted);
	}

	.cluster-count {
		font-size: 0.64rem;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	.topic-chip {
		fill: color-mix(in srgb, var(--chip-color) 18%, white);
		stroke: color-mix(in srgb, var(--chip-color) 52%, white 28%);
		stroke-width: 0.9;
	}

	.topic-chip-label {
		font-size: 0.58rem;
		font-weight: 700;
		fill: color-mix(in srgb, var(--color-text) 84%, var(--chip-color));
	}

	.cluster-edge {
		stroke: color-mix(in srgb, var(--color-text-muted) 56%, transparent);
		stroke-width: 1.15;
		stroke-opacity: var(--edge-opacity);
		fill: none;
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

	.node-pill {
		fill: color-mix(in srgb, var(--node-color) 10%, white 92%);
		stroke: color-mix(in srgb, var(--node-color) 32%, var(--color-border));
		stroke-width: 1;
	}

	g.is-selected .cluster-node {
		stroke: color-mix(in srgb, var(--node-color) 60%, white 40%);
		stroke-width: 3;
		filter: drop-shadow(0 0 10px color-mix(in srgb, var(--node-color) 26%, transparent));
	}

	g.is-selected .node-pill {
		stroke: color-mix(in srgb, var(--node-color) 62%, white);
		stroke-width: 2;
		fill: color-mix(in srgb, var(--node-color) 14%, white 90%);
	}

	.node-label {
		font-size: 0.72rem;
		fill: var(--color-text);
		pointer-events: none;
	}

	.node-pill-label,
	.node-pill-meta {
		font-family: var(--font-ui);
		pointer-events: none;
	}

	.node-pill-label {
		font-size: 0.72rem;
		font-weight: 700;
		fill: var(--color-text);
	}

	.node-pill-meta {
		font-size: 0.62rem;
		fill: var(--color-text-muted);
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

	.pill-hit {
		border-radius: 12px;
	}

	@media (max-width: 960px) {
		.cluster-hud {
			max-width: calc(100% - 2rem);
		}
	}
</style>
