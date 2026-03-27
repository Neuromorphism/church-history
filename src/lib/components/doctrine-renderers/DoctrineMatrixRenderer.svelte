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

	function relationLabel(relation: DoctrineTopicRelation): string {
		switch (relation) {
			case 'shared':
				return 'Shared';
			case 'near':
				return 'Near';
			case 'different':
				return 'Different';
			default:
				return 'Missing';
		}
	}

	function familySummary(row: DoctrineTopicComparisonRow, side: 'a' | 'b'): string {
		const summary = side === 'a' ? row.traditionA : row.traditionB;
		if (!summary) return 'No compiled position yet';
		return summary.families.map((family) => family.label).join(' · ');
	}
</script>

<div class="matrix">
	<div class="matrix-head">
		<div class="head-topic">Topic</div>
		<div class="head-tradition">{model.traditionA.short_name}</div>
		<div class="head-relation">Relation</div>
		<div class="head-tradition">{model.traditionB.short_name}</div>
	</div>

	{#each model.topicRows as row}
		<button
			class="matrix-row"
			class:active={activeTopicId === row.topic.id}
			onclick={() => onSelectTopic(row.topic.id)}
		>
			<div class="topic-cell">
				<div class="topic-title">{row.topic.title}</div>
				<div class="topic-meta">
					<span>{row.topic.cluster}</span>
					{#if row.evidenceCount}
						<span>{row.evidenceCount} split echoes</span>
					{/if}
					{#if row.regionalBoost}
						<span class="regional-note">{row.regionalBoost} regional signal</span>
					{/if}
				</div>
			</div>

			<div class="position-cell">
				<div class="position-status">{row.traditionA?.position.status ?? 'missing'}</div>
				<div class="position-family">{familySummary(row, 'a')}</div>
			</div>

			<div class="relation-cell" data-relation={row.relation}>
				<span>{relationLabel(row.relation)}</span>
			</div>

			<div class="position-cell">
				<div class="position-status">{row.traditionB?.position.status ?? 'missing'}</div>
				<div class="position-family">{familySummary(row, 'b')}</div>
			</div>
		</button>
	{/each}
</div>

<style>
	.matrix {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--color-border);
		border-radius: 14px;
		overflow: hidden;
		background:
			linear-gradient(180deg, color-mix(in srgb, var(--color-bg-card) 92%, transparent), transparent),
			var(--color-bg-secondary);
	}

	.matrix-head,
	.matrix-row {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr) 92px minmax(0, 1fr);
		gap: 0.75rem;
		align-items: center;
	}

	.matrix-head {
		padding: 0.7rem 0.95rem;
		background: color-mix(in srgb, var(--color-bg-tertiary) 88%, transparent);
		border-bottom: 1px solid var(--color-border);
		font-family: var(--font-ui);
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--color-text-muted);
	}

	.matrix-row {
		padding: 0.8rem 0.95rem;
		border-bottom: 1px solid color-mix(in srgb, var(--color-border) 70%, transparent);
		text-align: left;
		transition: background 0.15s ease;
	}

	.matrix-row:last-child {
		border-bottom: none;
	}

	.matrix-row:hover,
	.matrix-row.active {
		background: color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-card));
	}

	.topic-title {
		font-size: 0.92rem;
		font-weight: 600;
		color: var(--color-text);
		line-height: 1.35;
	}

	.topic-meta,
	.position-status,
	.position-family {
		font-family: var(--font-ui);
	}

	.topic-meta {
		margin-top: 0.28rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		font-size: 0.68rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.regional-note {
		color: var(--color-accent);
	}

	.position-cell {
		display: flex;
		flex-direction: column;
		gap: 0.24rem;
	}

	.position-status {
		font-size: 0.67rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-accent);
	}

	.position-family {
		font-size: 0.76rem;
		line-height: 1.45;
		color: var(--color-text-secondary);
	}

	.relation-cell {
		justify-self: center;
		padding: 0.32rem 0.55rem;
		border-radius: 999px;
		font-family: var(--font-ui);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
	}

	.relation-cell[data-relation='shared'] {
		border-color: color-mix(in srgb, #16a34a 45%, transparent);
		background: color-mix(in srgb, #16a34a 12%, transparent);
		color: #86efac;
	}

	.relation-cell[data-relation='near'] {
		border-color: color-mix(in srgb, #d97706 45%, transparent);
		background: color-mix(in srgb, #d97706 12%, transparent);
		color: #fdba74;
	}

	.relation-cell[data-relation='different'] {
		border-color: color-mix(in srgb, #dc2626 45%, transparent);
		background: color-mix(in srgb, #dc2626 12%, transparent);
		color: #fca5a5;
	}

	@media (max-width: 900px) {
		.matrix-head,
		.matrix-row {
			grid-template-columns: minmax(0, 1fr);
		}

		.head-tradition,
		.head-relation {
			display: none;
		}

		.relation-cell {
			justify-self: start;
		}
	}
</style>
