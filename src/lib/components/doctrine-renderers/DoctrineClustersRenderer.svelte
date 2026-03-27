<script lang="ts">
	import type { DoctrineSemanticModel, DoctrineTopicCluster } from '$lib/doctrine-visualization';

	let { semantic, activeTopicId, onSelectTopic } = $props<{
		semantic: DoctrineSemanticModel;
		activeTopicId: string | null;
		onSelectTopic: (topicId: string) => void;
	}>();

	const width = 980;
	const groupTop = 76;
	const groupSpacing = 280;
	const topicSpacing = 210;
	const coreRadius = 52;
	const familyRadius = 78;
	const vectorPanelWidth = 116;

	let height = $derived(
		groupTop +
			Math.max(...semantic.clusterGroups.map((group: DoctrineSemanticModel['clusterGroups'][number]) => group.topicIds.length), 1) *
				topicSpacing +
			124
	);

	function relationColor(relation: DoctrineTopicCluster['relation']): string {
		switch (relation) {
			case 'shared':
				return '#16a34a';
			case 'near':
				return '#d97706';
			case 'different':
				return '#dc2626';
			default:
				return '#64748b';
		}
	}

	function groupIndex(clusterId: string): number {
		return semantic.clusterGroups.findIndex(
			(group: DoctrineSemanticModel['clusterGroups'][number]) => group.id === clusterId
		);
	}

	function topicIndex(topic: DoctrineTopicCluster): number {
		return semantic.topicClusters
			.filter((entry: DoctrineTopicCluster) => entry.cluster === topic.cluster)
			.findIndex((entry: DoctrineTopicCluster) => entry.id === topic.id);
	}

	function centerFor(topic: DoctrineTopicCluster): { x: number; y: number } {
		return {
			x: 164 + groupIndex(topic.cluster) * groupSpacing,
			y: groupTop + topicIndex(topic) * topicSpacing
		};
	}

	function familyPoint(topic: DoctrineTopicCluster, index: number): { x: number; y: number } {
		const center = centerFor(topic);
		const total = Math.max(topic.families.length, 1);
		const angle = -Math.PI / 2 + (index / total) * Math.PI * 2;
		return {
			x: center.x + Math.cos(angle) * familyRadius,
			y: center.y + Math.sin(angle) * familyRadius
		};
	}

	function familyPointById(topic: DoctrineTopicCluster, familyId: string): { x: number; y: number } | null {
		const index = topic.families.findIndex((family) => family.id === familyId);
		return index >= 0 ? familyPoint(topic, index) : null;
	}

	function markerPoint(topic: DoctrineTopicCluster, side: DoctrineTopicCluster['sides'][number]): { x: number; y: number } {
		const center = centerFor(topic);
		const selected = side.familyIds.map((id) => familyPointById(topic, id)).filter(Boolean) as Array<{
			x: number;
			y: number;
		}>;

		if (!selected.length) {
			return {
				x: center.x + (side.side === 'a' ? -22 : 22),
				y: center.y
			};
		}

		return {
			x: selected.reduce((sum, point) => sum + point.x, 0) / selected.length + (side.side === 'a' ? -14 : 14),
			y: selected.reduce((sum, point) => sum + point.y, 0) / selected.length
		};
	}

	function vectorBarX(topic: DoctrineTopicCluster, side: 'a' | 'b'): number {
		const center = centerFor(topic);
		return side === 'a' ? center.x - vectorPanelWidth - 30 : center.x + 30;
	}
</script>

<svg viewBox={`0 0 ${width} ${height}`} class="clusters" aria-label="Doctrine cluster field">
	<defs>
		<pattern id="cluster-grid" width="24" height="24" patternUnits="userSpaceOnUse">
			<path d="M 24 0 L 0 0 0 24" fill="none" class="grid-line" />
		</pattern>
	</defs>

	<rect x="0" y="0" width={width} height={height} class="field-bg" />
	<rect x="0" y="0" width={width} height={height} fill="url(#cluster-grid)" opacity="0.45" />

	{#each semantic.clusterGroups as group, index}
		<g transform={`translate(${164 + index * groupSpacing}, 28)`}>
			<text x="0" y="0" class="group-label" text-anchor="middle">{group.label}</text>
			<text x="0" y="18" class="group-meta" text-anchor="middle">
				intensity {Math.round(group.intensity * 100)}%
			</text>
		</g>
	{/each}

	{#each semantic.topicClusters as topic}
		{@const center = centerFor(topic)}
		{@const left = topic.sides[0]}
		{@const right = topic.sides[1]}
		{@const leftMarker = markerPoint(topic, left)}
		{@const rightMarker = markerPoint(topic, right)}
		<g>
			<rect
				x={center.x - 136}
				y={center.y - 116}
				width="272"
				height="234"
				rx="18"
				class="topic-hit"
				class:is-active={activeTopicId === topic.id}
				role="button"
				tabindex="0"
				onclick={() => onSelectTopic(topic.id)}
				onkeydown={(event) => event.key === 'Enter' && onSelectTopic(topic.id)}
			/>

			<ellipse
				cx={center.x}
				cy={center.y}
				rx="102"
				ry="92"
				class="cluster-shell"
				style="--topic-color: {relationColor(topic.relation)}"
			/>
			<circle
				cx={center.x}
				cy={center.y}
				r={coreRadius}
				class="cluster-core"
				style="--topic-color: {relationColor(topic.relation)}"
			/>

			{#each topic.families as family, index}
				{@const familyPt = familyPoint(topic, index)}
				<line x1={center.x} y1={center.y} x2={familyPt.x} y2={familyPt.y} class="family-link" />
				<circle
					cx={familyPt.x}
					cy={familyPt.y}
					r={family.isDominant ? 11 : 9}
					class="family-node"
					class:is-dominant={family.isDominant}
				/>
				<text x={familyPt.x} y={familyPt.y - 16} class="family-label" text-anchor="middle">
					{family.label}
				</text>
			{/each}

			<line x1={leftMarker.x} y1={leftMarker.y} x2={center.x} y2={center.y} class="marker-stem" />
			<line x1={rightMarker.x} y1={rightMarker.y} x2={center.x} y2={center.y} class="marker-stem" />

			{#each left.familyIds as familyId}
				{@const point = familyPointById(topic, familyId)}
				{#if point}
					<line
						x1={leftMarker.x}
						y1={leftMarker.y}
						x2={point.x}
						y2={point.y}
						class="marker-link"
						style="--marker-color: {left.color}"
					/>
				{/if}
			{/each}

			{#each right.familyIds as familyId}
				{@const point = familyPointById(topic, familyId)}
				{#if point}
					<line
						x1={rightMarker.x}
						y1={rightMarker.y}
						x2={point.x}
						y2={point.y}
						class="marker-link"
						style="--marker-color: {right.color}"
					/>
				{/if}
			{/each}

			<circle cx={leftMarker.x} cy={leftMarker.y} r="10" class="tradition-marker" style="--marker-color: {left.color}" />
			<circle cx={rightMarker.x} cy={rightMarker.y} r="10" class="tradition-marker" style="--marker-color: {right.color}" />

			<text x={center.x} y={center.y - 12} class="topic-title" text-anchor="middle">{topic.title}</text>
			<text x={center.x} y={center.y + 10} class="topic-meta" text-anchor="middle">{topic.relation}</text>
			<text x={center.x} y={center.y + 28} class="topic-meta" text-anchor="middle">
				{topic.splitEchoCount} split echoes · {topic.nearAgreementCount} near-agreements
			</text>
			<text x={center.x} y={center.y + 44} class="topic-meta" text-anchor="middle">
				{semantic.regionalBiasApplied ? `${topic.regionalSignalCount} regional signals` : 'regional bias off'}
			</text>

			<g transform={`translate(${vectorBarX(topic, 'a')}, ${center.y + 64})`}>
				<rect width={vectorPanelWidth} height="66" rx="10" class="vector-panel" />
				<text x="8" y="13" class="vector-label">{left.shortName}</text>
				{#each left.subVectors.slice(0, 4) as vector, index}
					<text x="8" y={25 + index * 10} class="vector-meta">{vector.label}</text>
					<rect x="58" y={19 + index * 10} width="48" height="5" rx="999" class="vector-track" />
					<rect
						x="58"
						y={19 + index * 10}
						width={Math.max(3, vector.value * 48)}
						height="5"
						rx="999"
						class="vector-fill"
						style="--marker-color: {left.color}"
					/>
				{/each}
			</g>

			<g transform={`translate(${vectorBarX(topic, 'b')}, ${center.y + 64})`}>
				<rect width={vectorPanelWidth} height="66" rx="10" class="vector-panel" />
				<text x="8" y="13" class="vector-label">{right.shortName}</text>
				{#each right.subVectors.slice(0, 4) as vector, index}
					<text x="8" y={25 + index * 10} class="vector-meta">{vector.label}</text>
					<rect x="58" y={19 + index * 10} width="48" height="5" rx="999" class="vector-track" />
					<rect
						x="58"
						y={19 + index * 10}
						width={Math.max(3, vector.value * 48)}
						height="5"
						rx="999"
						class="vector-fill"
						style="--marker-color: {right.color}"
					/>
				{/each}
			</g>
		</g>
	{/each}
</svg>

<style>
	.clusters {
		display: block;
		width: 100%;
		height: auto;
		border: 1px solid var(--color-border);
		border-radius: 18px;
		background:
			radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--color-accent) 10%, transparent), transparent 32%),
			color-mix(in srgb, var(--color-bg-card) 94%, transparent);
	}

	.field-bg {
		fill: color-mix(in srgb, #0f172a 26%, var(--color-bg-card));
	}

	.grid-line {
		stroke: color-mix(in srgb, #94a3b8 16%, transparent);
		stroke-width: 1;
	}

	.group-label,
	.group-meta,
	.topic-meta,
	.family-label,
	.vector-label,
	.vector-meta {
		font-family: var(--font-ui);
	}

	.group-label {
		font-size: 11px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		fill: var(--color-text-muted);
	}

	.group-meta,
	.topic-meta,
	.vector-meta {
		font-size: 9px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		fill: var(--color-text-muted);
	}

	.topic-hit {
		fill: transparent;
		stroke: transparent;
	}

	.topic-hit:hover,
	.topic-hit.is-active {
		fill: color-mix(in srgb, var(--color-accent) 7%, transparent);
		stroke: color-mix(in srgb, var(--color-accent) 16%, transparent);
	}

	.cluster-shell {
		fill: color-mix(in srgb, var(--topic-color) 12%, transparent);
		stroke: color-mix(in srgb, var(--topic-color) 58%, transparent);
		stroke-width: 1.4;
	}

	.cluster-core {
		fill: color-mix(in srgb, var(--topic-color) 16%, var(--color-bg-secondary));
		stroke: color-mix(in srgb, var(--topic-color) 78%, transparent);
		stroke-width: 1.6;
	}

	.family-link,
	.marker-stem {
		stroke: color-mix(in srgb, var(--color-border) 76%, transparent);
		stroke-width: 1;
	}

	.marker-link {
		stroke: var(--marker-color);
		stroke-width: 2.4;
		opacity: 0.68;
	}

	.family-node {
		fill: color-mix(in srgb, var(--color-bg-secondary) 90%, transparent);
		stroke: color-mix(in srgb, var(--color-border) 86%, transparent);
		stroke-width: 1.1;
	}

	.family-node.is-dominant {
		stroke: color-mix(in srgb, var(--color-accent) 70%, transparent);
		fill: color-mix(in srgb, var(--color-accent) 14%, transparent);
	}

	.family-label {
		font-size: 9px;
		fill: var(--color-text-secondary);
	}

	.tradition-marker {
		fill: var(--marker-color);
		stroke: color-mix(in srgb, white 64%, transparent);
		stroke-width: 1.2;
	}

	.topic-title {
		font-size: 13px;
		font-weight: 600;
		fill: var(--color-text);
	}

	.vector-panel {
		fill: color-mix(in srgb, var(--color-bg-secondary) 92%, transparent);
		stroke: color-mix(in srgb, var(--color-border) 82%, transparent);
		stroke-width: 1;
	}

	.vector-label {
		font-size: 9px;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		fill: var(--color-text-muted);
	}

	.vector-track {
		fill: color-mix(in srgb, var(--color-border) 70%, transparent);
	}

	.vector-fill {
		fill: var(--marker-color);
	}
</style>
