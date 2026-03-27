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
				return 'Near agreement';
			case 'different':
				return 'Different';
			default:
				return 'Missing';
		}
	}

	function summaryText(row: DoctrineTopicComparisonRow, side: 'a' | 'b'): string {
		const summary = side === 'a' ? row.traditionA : row.traditionB;
		if (!summary) return 'No compiled position yet.';
		return summary.position.short_summary;
	}
</script>

<div class="dossiers">
	{#each model.topicRows as row}
		<button
			class="dossier-row"
			class:active={activeTopicId === row.topic.id}
			onclick={() => onSelectTopic(row.topic.id)}
		>
			<div class="dossier-card">
				<div class="card-kicker">{model.traditionA.short_name}</div>
				<div class="card-summary">{summaryText(row, 'a')}</div>
			</div>
			<div class="topic-column">
				<div class="topic-heading">{row.topic.title}</div>
				<div class="topic-relation" data-relation={row.relation}>{relationLabel(row.relation)}</div>
				{#if row.regionalBoost}
					<div class="topic-subnote">Localized</div>
				{/if}
			</div>
			<div class="dossier-card">
				<div class="card-kicker">{model.traditionB.short_name}</div>
				<div class="card-summary">{summaryText(row, 'b')}</div>
			</div>
		</button>
	{/each}
</div>

<style>
	.dossiers {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.dossier-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 150px minmax(0, 1fr);
		gap: 0.75rem;
		align-items: stretch;
		padding: 0;
		text-align: left;
	}

	.dossier-card,
	.topic-column {
		border: 1px solid var(--color-border);
		border-radius: 14px;
		background: color-mix(in srgb, var(--color-bg-card) 90%, transparent);
	}

	.dossier-card {
		padding: 0.85rem 0.95rem;
	}

	.topic-column {
		padding: 0.8rem 0.7rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
	}

	.dossier-row:hover .dossier-card,
	.dossier-row:hover .topic-column,
	.dossier-row.active .dossier-card,
	.dossier-row.active .topic-column {
		border-color: color-mix(in srgb, var(--color-accent) 30%, transparent);
		background: color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-card));
	}

	.card-kicker,
	.topic-relation,
	.topic-subnote {
		font-family: var(--font-ui);
	}

	.card-kicker {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--color-accent);
		margin-bottom: 0.3rem;
	}

	.card-summary {
		font-size: 0.86rem;
		line-height: 1.5;
		color: var(--color-text-secondary);
	}

	.topic-heading {
		font-size: 0.82rem;
		font-weight: 600;
		text-align: center;
		line-height: 1.35;
		color: var(--color-text);
	}

	.topic-relation {
		font-size: 0.67rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		padding: 0.24rem 0.5rem;
		border-radius: 999px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
	}

	.topic-relation[data-relation='shared'] {
		color: #86efac;
		border-color: color-mix(in srgb, #16a34a 40%, transparent);
		background: color-mix(in srgb, #16a34a 12%, transparent);
	}

	.topic-relation[data-relation='near'] {
		color: #fdba74;
		border-color: color-mix(in srgb, #d97706 40%, transparent);
		background: color-mix(in srgb, #d97706 12%, transparent);
	}

	.topic-relation[data-relation='different'] {
		color: #fca5a5;
		border-color: color-mix(in srgb, #dc2626 40%, transparent);
		background: color-mix(in srgb, #dc2626 12%, transparent);
	}

	.topic-subnote {
		font-size: 0.64rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	@media (max-width: 900px) {
		.dossier-row {
			grid-template-columns: 1fr;
		}
	}
</style>
