<script lang="ts">
	import {
		developerMatrixVisualizationStyle,
		doctrineReference,
		selectedEvent,
		selectedGeographyLens,
		selectedSplit,
		selectedTradition,
		splits,
		traditions
	} from '$lib/stores';
	import { buildMainVisualizationModel } from '$lib/main-visualization';
	import {
		DEVELOPER_MATRIX_VISUALIZATION_INFO,
		DOCTRINE_TOPIC_INFO,
		type DoctrineTopic
	} from '$lib/types';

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

	function splitCellLabel(state: string) {
		switch (state) {
			case 'branch':
				return 'Branch';
			case 'continuity':
				return 'Continuity';
			case 'elsewhere':
				return 'Already elsewhere';
			default:
				return 'Not yet present';
		}
	}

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
		[...model.traditions].sort((left, right) => {
			if (left.tradition.id === $selectedTradition) return -1;
			if (right.tradition.id === $selectedTradition) return 1;
			return left.tradition.start_year - right.tradition.start_year;
		})
	);
</script>

<div class="matrix-shell">
	<div class="matrix-hud">
		<div>
			<div class="kicker">Main Visualization · Matrix</div>
			<h2>{DEVELOPER_MATRIX_VISUALIZATION_INFO[$developerMatrixVisualizationStyle].label}</h2>
		</div>
		<p>{DEVELOPER_MATRIX_VISUALIZATION_INFO[$developerMatrixVisualizationStyle].note}</p>
	</div>

	<div class="matrix-scroll">
		<div
			class="matrix-grid"
			class:is-split={$developerMatrixVisualizationStyle === 'split-matrix'}
			style={`grid-template-columns: 15rem repeat(${$developerMatrixVisualizationStyle === 'split-matrix' ? model.splitColumns.length : model.topicColumns.length}, minmax(${$developerMatrixVisualizationStyle === 'split-matrix' ? '5.75rem' : '7rem'}, 1fr));`}
		>
			<div class="corner-cell">Tradition</div>
			{#if $developerMatrixVisualizationStyle === 'split-matrix'}
				{#each model.splitColumns as column}
					<div class="header-cell">
						<div class="header-year">{column.year}</div>
						<div class="header-title">{column.title}</div>
					</div>
				{/each}
			{:else}
				{#each model.topicColumns as column}
					<div class="header-cell">
						<div class="header-title">{column.label}</div>
						<div class="header-topic" style={`--topic-color:${column.color};`}></div>
					</div>
				{/each}
			{/if}

			{#each sortedTraditions as tradition}
				<button
					class="row-head"
					class:is-selected={$selectedTradition === tradition.tradition.id}
					onclick={() => selectTradition(tradition.tradition.id)}
				>
					<span class="row-name">{tradition.tradition.short_name}</span>
					<span class="row-meta">
						{tradition.lineageRootLabel} · {tradition.tradition.start_year}
					</span>
				</button>

				{#if $developerMatrixVisualizationStyle === 'split-matrix'}
					{#each tradition.splitStates as splitState}
						<button
							class="matrix-cell split-cell"
							data-state={splitState.state}
							onclick={() => openSplit(splitState.splitId)}
							title={`${tradition.tradition.short_name}: ${splitCellLabel(splitState.state)} at ${splitState.title}`}
						>
							<div class="cell-kicker">{splitCellLabel(splitState.state)}</div>
							<div class="cell-main">
								{#if splitState.state === 'branch' || splitState.state === 'continuity'}
									{splitState.pathLabel ?? 'Recorded path'}
								{:else}
									{splitState.state === 'elsewhere' ? 'Separate branch' : 'Not yet formed'}
								{/if}
							</div>
						</button>
					{/each}
				{:else}
					{#each model.topicColumns as topic}
						{@const intensity = tradition.normalizedTopicScores[topic.id]}
						{@const coverageBoost = tradition.doctrineCoverage > 0 ? 0.18 : 0}
						<button
							class="matrix-cell topic-cell"
							class:is-selected={$selectedTradition === tradition.tradition.id}
							style={`--topic-color:${topic.color}; --topic-opacity:${Math.max(0.08, intensity + coverageBoost)};`}
							onclick={() => selectTradition(tradition.tradition.id)}
							title={`${tradition.tradition.short_name}: ${DOCTRINE_TOPIC_INFO[topic.id].label}`}
						>
							<div class="cell-kicker">{Math.round(intensity * 100)}%</div>
							<div class="cell-main">{DOCTRINE_TOPIC_INFO[topic.id].label}</div>
						</button>
					{/each}
				{/if}
			{/each}
		</div>
	</div>
</div>

<style>
	.matrix-shell {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		background:
			linear-gradient(180deg, color-mix(in srgb, var(--color-bg-secondary) 82%, #f5efe2), var(--color-bg)),
			var(--color-bg);
	}

	.matrix-hud {
		padding: 1rem 1rem 0.85rem;
		border-bottom: 1px solid color-mix(in srgb, var(--color-border) 78%, #c08457);
		background: color-mix(in srgb, var(--color-bg-card) 86%, transparent);
	}

	.kicker,
	.header-year,
	.row-meta,
	.cell-kicker {
		font-family: var(--font-ui);
	}

	.kicker {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--color-accent);
		margin-bottom: 0.2rem;
	}

	.matrix-hud h2 {
		font-size: 1rem;
		margin-bottom: 0.22rem;
	}

	.matrix-hud p {
		font-size: 0.88rem;
		line-height: 1.55;
		color: var(--color-text-secondary);
		max-width: 42rem;
	}

	.matrix-scroll {
		flex: 1;
		overflow: auto;
		padding: 1rem;
	}

	.matrix-grid {
		display: grid;
		gap: 0.42rem;
		align-items: stretch;
	}

	.corner-cell,
	.header-cell,
	.row-head,
	.matrix-cell {
		border-radius: 16px;
		border: 1px solid var(--color-border);
		background: color-mix(in srgb, var(--color-bg-card) 88%, transparent);
	}

	.corner-cell,
	.header-cell {
		padding: 0.7rem 0.8rem;
	}

	.corner-cell {
		font-size: 0.82rem;
		font-weight: 700;
		color: var(--color-text);
		display: flex;
		align-items: center;
	}

	.header-cell {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-height: 5.1rem;
	}

	.header-year {
		font-size: 0.67rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	.header-title {
		font-size: 0.8rem;
		line-height: 1.3;
		color: var(--color-text);
	}

	.header-topic {
		width: 100%;
		height: 0.35rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--topic-color) 72%, transparent);
	}

	.row-head,
	.matrix-cell {
		padding: 0.72rem 0.8rem;
		text-align: left;
		cursor: pointer;
	}

	.row-head {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.row-head.is-selected,
	.topic-cell.is-selected {
		border-color: color-mix(in srgb, var(--color-accent) 70%, var(--color-border));
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-accent) 30%, transparent);
	}

	.row-name {
		font-size: 0.86rem;
		font-weight: 700;
		color: var(--color-text);
	}

	.row-meta {
		font-size: 0.67rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	.matrix-cell {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		min-height: 5rem;
	}

	.cell-kicker {
		font-size: 0.65rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	.cell-main {
		font-size: 0.78rem;
		line-height: 1.38;
		color: var(--color-text-secondary);
	}

	.split-cell[data-state='branch'] {
		border-color: color-mix(in srgb, #dc2626 26%, var(--color-border));
		background: color-mix(in srgb, #dc2626 10%, var(--color-bg-card));
	}

	.split-cell[data-state='continuity'] {
		border-color: color-mix(in srgb, #0f766e 24%, var(--color-border));
		background: color-mix(in srgb, #0f766e 9%, var(--color-bg-card));
	}

	.split-cell[data-state='elsewhere'] {
		border-color: color-mix(in srgb, #7c3aed 18%, var(--color-border));
		background: color-mix(in srgb, #7c3aed 7%, var(--color-bg-card));
	}

	.topic-cell {
		background:
			linear-gradient(180deg, color-mix(in srgb, var(--topic-color) calc(var(--topic-opacity) * 100%), transparent), transparent 86%),
			color-mix(in srgb, var(--color-bg-card) 90%, transparent);
	}

	@media (max-width: 960px) {
		.matrix-scroll {
			padding: 0.75rem;
		}
	}
</style>
