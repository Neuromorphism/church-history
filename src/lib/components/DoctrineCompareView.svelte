<script lang="ts">
	import { developerBeliefVisualizationStyle, selectedGeographyLens } from '$lib/stores';
	import { DEVELOPER_BELIEF_VISUALIZATION_INFO, GEOGRAPHY_LENS_INFO } from '$lib/types';
	import type { DoctrineComparisonModel, DoctrineTopicComparisonRow } from '$lib/doctrine-compare';
	import type { DoctrineSource } from '$lib/doctrine-types';
	import { buildDoctrineSemanticModel } from '$lib/doctrine-visualization';
	import DoctrineMatrixRenderer from '$lib/components/doctrine-renderers/DoctrineMatrixRenderer.svelte';
	import DoctrineDecisionBraidRenderer from '$lib/components/doctrine-renderers/DoctrineDecisionBraidRenderer.svelte';
	import TraditionDossiersRenderer from '$lib/components/doctrine-renderers/TraditionDossiersRenderer.svelte';
	import DoctrineClustersRenderer from '$lib/components/doctrine-renderers/DoctrineClustersRenderer.svelte';
	import TraditionTensorRenderer from '$lib/components/doctrine-renderers/TraditionTensorRenderer.svelte';

	let { model } = $props<{ model: DoctrineComparisonModel }>();
	let activeTopicId = $state<string | null>(null);

	$effect(() => {
		if (!activeTopicId || !model.topicRows.some((row: DoctrineTopicComparisonRow) => row.topic.id === activeTopicId)) {
			activeTopicId = model.topicRows[0]?.topic.id ?? null;
		}
	});

	function selectTopic(topicId: string) {
		activeTopicId = topicId;
	}

	function relationLabel(row: DoctrineTopicComparisonRow): string {
		if (row.relation === 'shared') return 'The two traditions land in the same family here.';
		if (row.relation === 'near') return 'They overlap materially, but the wording or boundaries still matter.';
		if (row.relation === 'different') return 'This is one of the stronger fault lines in the current atlas.';
		return 'One or both traditions are still missing compiled coverage for this topic.';
	}

	function firstParagraph(markdown: string): string {
		return markdown
			.replace(/^#.*$/gm, '')
			.replace(/`/g, '')
			.split('\n\n')
			.map((chunk) => chunk.trim())
			.find(Boolean) ?? '';
	}

	function sourceList(sources: DoctrineSource[]): string {
		return sources.map((source: DoctrineSource) => source.title).join(' · ');
	}

	function regionShortLabel(regionId: string): string {
		return GEOGRAPHY_LENS_INFO[regionId as keyof typeof GEOGRAPHY_LENS_INFO]?.shortLabel ?? regionId;
	}

	let activeRow = $derived(
		model.topicRows.find((row: DoctrineTopicComparisonRow) => row.topic.id === activeTopicId) ??
			model.topicRows[0] ??
			null
	);
	let semantic = $derived(buildDoctrineSemanticModel(model));
</script>

<div class="doctrine-view">
	<div class="doctrine-summary">
		<div>
			<div class="section-kicker">Belief Atlas</div>
			<h3>Accumulated doctrinal comparison</h3>
		</div>
		<div class="summary-metrics">
			<span>{model.relationCounts.different} different</span>
			<span>{model.relationCounts.near} near</span>
			<span>{model.relationCounts.shared} shared</span>
			<span>{model.coverage.sharedCoverage} topics with both sides compiled</span>
		</div>
		<p class="summary-note">
			{DEVELOPER_BELIEF_VISUALIZATION_INFO[$developerBeliefVisualizationStyle].note}
		</p>
		<p class="summary-note">
			{$selectedGeographyLens === 'all'
				? 'Regional bias is off. Geography can still shape clustering and interpretation, but it is not filtering the view.'
				: $selectedGeographyLens === 'united-states'
					? 'United States is the default lens.'
					: `${GEOGRAPHY_LENS_INFO[$selectedGeographyLens].label} is currently weighted most strongly.`}
		</p>
	</div>

	{#if $developerBeliefVisualizationStyle === 'decision-braid'}
		<DoctrineDecisionBraidRenderer model={model} {activeTopicId} onSelectTopic={selectTopic} />
	{:else if $developerBeliefVisualizationStyle === 'doctrine-clusters'}
		<DoctrineClustersRenderer {semantic} {activeTopicId} onSelectTopic={selectTopic} />
	{:else if $developerBeliefVisualizationStyle === 'tradition-tensor'}
		<TraditionTensorRenderer {semantic} {activeTopicId} onSelectTopic={selectTopic} />
	{:else if $developerBeliefVisualizationStyle === 'tradition-dossiers'}
		<TraditionDossiersRenderer model={model} {activeTopicId} onSelectTopic={selectTopic} />
	{:else}
		<DoctrineMatrixRenderer model={model} {activeTopicId} onSelectTopic={selectTopic} />
	{/if}

	{#if model.regionalMovements.length}
		<div class="regional-section">
			<h4>
				{#if $selectedGeographyLens === 'all'}
					Regional Signals Across All Regions
				{:else}
					Regional Emphasis From {GEOGRAPHY_LENS_INFO[$selectedGeographyLens].label}
				{/if}
			</h4>
			<div class="regional-list">
				{#each model.regionalMovements as movement}
					<div class="regional-card">
						<div class="regional-title">
							{movement.title}
							{#if $selectedGeographyLens === 'all'}
								<span class="regional-region">· {regionShortLabel(movement.region_id)}</span>
							{/if}
						</div>
						<p>{movement.summary}</p>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	{#if activeRow}
		<div class="topic-detail">
			<div class="topic-detail-head">
				<div>
					<div class="section-kicker">Active Topic</div>
					<h4>{activeRow.topic.title}</h4>
				</div>
				<div class="relation-pill" data-relation={activeRow.relation}>{activeRow.relation}</div>
			</div>

			<p class="topic-why">{activeRow.topic.why_it_matters}</p>
			<p class="topic-brief">{firstParagraph(activeRow.topic.brief_markdown)}</p>
			<p class="topic-brief">{relationLabel(activeRow)}</p>

			<div class="position-grid">
				<div class="position-card">
					<div class="position-kicker">{model.traditionA.short_name}</div>
					{#if activeRow.traditionA}
						<div class="position-summary">{activeRow.traditionA.position.medium_summary}</div>
						<div class="meta-line">
							Basis:
							{sourceList(activeRow.traditionA.basisSources)}
						</div>
					{:else}
						<div class="position-summary">No compiled doctrine brief yet.</div>
					{/if}
				</div>

				<div class="position-card">
					<div class="position-kicker">{model.traditionB.short_name}</div>
					{#if activeRow.traditionB}
						<div class="position-summary">{activeRow.traditionB.position.medium_summary}</div>
						<div class="meta-line">
							Basis:
							{sourceList(activeRow.traditionB.basisSources)}
						</div>
					{:else}
						<div class="position-summary">No compiled doctrine brief yet.</div>
					{/if}
				</div>
			</div>

			{#if activeRow.nearAgreements.length}
				<div class="subsection">
					<h5>Heated Near-Agreements</h5>
					{#each activeRow.nearAgreements as note}
						<div class="note-card">
							<strong>{note.title}</strong>
							<p>{note.summary}</p>
						</div>
					{/each}
				</div>
			{/if}

			{#if activeRow.evidenceSplits.length}
				<div class="subsection">
					<h5>Split Echoes In The Timeline</h5>
					<div class="split-list">
						{#each activeRow.evidenceSplits as split}
							<span class="split-chip">{split.year} · {split.title}</span>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.doctrine-view {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.doctrine-summary,
	.topic-detail,
	.regional-card,
	.note-card,
	.position-card {
		border: 1px solid var(--color-border);
		border-radius: 14px;
		background: color-mix(in srgb, var(--color-bg-card) 90%, transparent);
	}

	.doctrine-summary,
	.topic-detail {
		padding: 1rem;
	}

	.section-kicker,
	.summary-metrics,
	.position-kicker,
	.meta-line,
	.relation-pill,
	.split-chip {
		font-family: var(--font-ui);
	}

	.section-kicker {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.07em;
		color: var(--color-accent);
		margin-bottom: 0.18rem;
	}

	.doctrine-summary h3,
	.topic-detail h4 {
		font-size: 1rem;
	}

	.summary-metrics {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
		margin: 0.7rem 0 0.5rem;
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	.summary-note,
	.topic-why,
	.topic-brief,
	.position-summary,
	.regional-card p,
	.note-card p {
		font-size: 0.9rem;
		line-height: 1.65;
		color: var(--color-text-secondary);
	}

	.regional-section h4,
	.subsection h5 {
		font-size: 0.82rem;
		margin-bottom: 0.55rem;
	}

	.regional-list {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 0.75rem;
	}

	.regional-card,
	.note-card {
		padding: 0.85rem;
	}

	.regional-title {
		font-weight: 600;
		color: var(--color-text);
		margin-bottom: 0.3rem;
	}

	.regional-region {
		font-family: var(--font-ui);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	.topic-detail-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.8rem;
		margin-bottom: 0.65rem;
	}

	.relation-pill {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		padding: 0.26rem 0.55rem;
		border-radius: 999px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
	}

	.relation-pill[data-relation='shared'] {
		color: #86efac;
		border-color: color-mix(in srgb, #16a34a 40%, transparent);
		background: color-mix(in srgb, #16a34a 12%, transparent);
	}

	.relation-pill[data-relation='near'] {
		color: #fdba74;
		border-color: color-mix(in srgb, #d97706 40%, transparent);
		background: color-mix(in srgb, #d97706 12%, transparent);
	}

	.relation-pill[data-relation='different'] {
		color: #fca5a5;
		border-color: color-mix(in srgb, #dc2626 40%, transparent);
		background: color-mix(in srgb, #dc2626 12%, transparent);
	}

	.position-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.8rem;
		margin-top: 0.8rem;
	}

	.position-card {
		padding: 0.85rem;
	}

	.position-kicker,
	.meta-line {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-accent);
	}

	.position-summary {
		margin: 0.45rem 0 0.6rem;
	}

	.meta-line {
		color: var(--color-text-muted);
		line-height: 1.5;
	}

	.subsection {
		margin-top: 1rem;
	}

	.split-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.split-chip {
		font-size: 0.68rem;
		padding: 0.2rem 0.5rem;
		border-radius: 999px;
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
		border: 1px solid var(--color-border);
	}

	@media (max-width: 900px) {
		.position-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
