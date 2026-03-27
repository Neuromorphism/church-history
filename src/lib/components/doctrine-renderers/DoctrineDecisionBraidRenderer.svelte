<script lang="ts">
	import type {
		DoctrineComparisonModel,
		DoctrineTopicComparisonRow,
		DoctrineTopicRelation
	} from '$lib/doctrine-compare';

	let { model, activeTopicId, onSelectTopic } = $props<{
		model: DoctrineComparisonModel;
		activeTopicId: string | null;
		onSelectTopic: (topicId: string) => void;
	}>();

	const leftX = 112;
	const centerX = 430;
	const rightX = 748;
	const topY = 42;
	const rowGap = 92;
	const width = 860;
	let height = $derived(topY * 2 + Math.max(model.topicRows.length - 1, 0) * rowGap + 44);

	function rowY(index: number): number {
		return topY + index * rowGap;
	}

	function relationColor(relation: DoctrineTopicRelation): string {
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

	function curvePath(row: DoctrineTopicComparisonRow, index: number, side: 'left' | 'right'): string {
		const y = rowY(index);
		const centerSpread = row.relation === 'shared' ? 0 : row.relation === 'near' ? 18 : 34;
		const startX = side === 'left' ? leftX : rightX;
		const innerX = side === 'left' ? centerX - centerSpread : centerX + centerSpread;
		const controlX = side === 'left' ? 274 : 586;
		return `M ${startX} ${y} C ${controlX} ${y}, ${controlX} ${y}, ${innerX} ${y}`;
	}

	function rowBand(row: DoctrineTopicComparisonRow, index: number): string {
		const y = rowY(index);
		const spread = row.relation === 'shared' ? 0 : row.relation === 'near' ? 18 : 34;
		return `M ${centerX - spread} ${y} L ${centerX + spread} ${y}`;
	}
</script>

<svg viewBox={`0 0 ${width} ${height}`} class="braid" aria-label="Doctrine decision braid">
	<text x={leftX} y="18" class="axis-label" text-anchor="middle">{model.traditionA.short_name}</text>
	<text x={centerX} y="18" class="axis-label" text-anchor="middle">Doctrinal Question</text>
	<text x={rightX} y="18" class="axis-label" text-anchor="middle">{model.traditionB.short_name}</text>

	<line x1={leftX} y1="28" x2={leftX} y2={height - 18} class="axis-line" />
	<line x1={rightX} y1="28" x2={rightX} y2={height - 18} class="axis-line" />

	{#each model.topicRows as row, index}
		<rect
			x="24"
			y={rowY(index) - 27}
			width={width - 48}
			height="54"
			rx="12"
			class="hit-row"
			class:is-active={activeTopicId === row.topic.id}
			role="button"
			tabindex="0"
			onclick={() => onSelectTopic(row.topic.id)}
			onkeydown={(event) => event.key === 'Enter' && onSelectTopic(row.topic.id)}
		/>

		<path
			d={curvePath(row, index, 'left')}
			class="braid-lane"
			style="--row-color: {relationColor(row.relation)}"
		/>
		<path
			d={curvePath(row, index, 'right')}
			class="braid-lane"
			style="--row-color: {relationColor(row.relation)}"
		/>
		<path
			d={rowBand(row, index)}
			class="braid-band"
			style="--row-color: {relationColor(row.relation)}"
		/>

		<circle cx={leftX} cy={rowY(index)} r="7" class="endpoint" />
		<circle cx={rightX} cy={rowY(index)} r="7" class="endpoint" />
		<circle
			cx={centerX}
			cy={rowY(index)}
			r={row.regionalBoost ? 10 : 8}
			class="topic-node"
			style="--row-color: {relationColor(row.relation)}"
		/>

		<text x={centerX} y={rowY(index) - 15} text-anchor="middle" class="topic-label">
			{row.topic.title}
		</text>
		<text x={centerX} y={rowY(index) + 20} text-anchor="middle" class="topic-meta">
			{row.relation}
			{#if row.regionalBoost}
				· localized
			{/if}
			{#if row.evidenceCount}
				· {row.evidenceCount} split echoes
			{/if}
		</text>
	{/each}
</svg>

<style>
	.braid {
		display: block;
		width: 100%;
		height: auto;
		border: 1px solid var(--color-border);
		border-radius: 16px;
		background:
			radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--color-accent) 9%, transparent), transparent 34%),
			color-mix(in srgb, var(--color-bg-card) 92%, transparent);
	}

	.axis-label,
	.topic-meta {
		font-family: var(--font-ui);
	}

	.axis-label {
		font-size: 10px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		fill: var(--color-text-muted);
	}

	.axis-line {
		stroke: color-mix(in srgb, var(--color-border) 80%, transparent);
		stroke-width: 1;
	}

	.hit-row {
		fill: transparent;
		stroke: transparent;
	}

	.hit-row:hover,
	.hit-row.is-active {
		fill: color-mix(in srgb, var(--color-accent) 7%, transparent);
		stroke: color-mix(in srgb, var(--color-accent) 16%, transparent);
	}

	.braid-lane,
	.braid-band {
		fill: none;
		stroke: var(--row-color);
	}

	.braid-lane {
		stroke-width: 6;
		opacity: 0.7;
	}

	.braid-band {
		stroke-width: 10;
		opacity: 0.9;
		stroke-linecap: round;
	}

	.endpoint {
		fill: color-mix(in srgb, var(--color-bg-secondary) 82%, transparent);
		stroke: color-mix(in srgb, var(--color-border) 85%, transparent);
		stroke-width: 1.1;
	}

	.topic-node {
		fill: color-mix(in srgb, var(--row-color) 18%, var(--color-bg-secondary));
		stroke: var(--row-color);
		stroke-width: 1.7;
	}

	.topic-label {
		font-size: 13px;
		font-weight: 600;
		fill: var(--color-text);
	}

	.topic-meta {
		font-size: 10px;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		fill: var(--color-text-muted);
	}
</style>
