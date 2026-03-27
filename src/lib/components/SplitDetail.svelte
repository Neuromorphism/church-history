<script lang="ts">
	import { selectedSplit, splits, traditions } from '$lib/stores';
	import { DOCTRINE_TOPIC_INFO } from '$lib/types';
	import type { Split, Tradition } from '$lib/types';
	import { buildPathLabelMap, getSortedSplits, resolvePathBeforeSplit } from '$lib/lineage';

	interface PathDecisionDetail {
		id: string;
		label: string;
		decision: string;
		participants: Tradition[];
	}

	function close() {
		$selectedSplit = null;
	}

	function getPathDecisions(
		split: Split | null,
		allTraditions: Tradition[],
		sortedSplits: Split[]
	): PathDecisionDetail[] {
		if (!split) return [];

		return split.paths.map((path, index) => {
			const participants = allTraditions
				.filter((tradition) => {
					const priorPath = resolvePathBeforeSplit(tradition, split, sortedSplits);
					if (priorPath !== split.parent) return false;

					const explicitChoice = tradition.choices.find((entry) => entry.split === split.id)?.path;
					const resultingPath = explicitChoice ?? split.paths[0]?.id;
					return resultingPath === path.id;
				})
				.sort((a, b) => a.start_year - b.start_year || a.short_name.localeCompare(b.short_name));

			return {
				id: path.id,
				label: path.label,
				decision:
					path.decision ??
					(index === 0
						? 'This branch continued with the default decision in the current dataset.'
						: 'This branch took the alternative decision recorded for this split.'),
				participants
			};
		});
	}

	let split = $derived($selectedSplit);
	let sortedSplits = $derived(getSortedSplits($splits));
	let pathLabelMap = $derived(buildPathLabelMap($splits));
	let parentLabel = $derived(split ? (pathLabelMap.get(split.parent) ?? split.parent) : '');
	let pathDecisions = $derived(getPathDecisions(split, $traditions, sortedSplits));
</script>

{#if split}
	<aside class="detail-panel">
		<div class="detail-header">
			<button class="close-btn" onclick={close} aria-label="Close detail panel">&times;</button>
			<div class="split-year">{split.year} AD</div>
			<h2 class="split-title">{split.title}</h2>
			<div class="split-meta">
				<span class="badge split-badge">Split Point</span>
				<span class="badge parent-badge">Parent Stream: {parentLabel}</span>
			</div>
		</div>

		<div class="detail-body">
			<p class="summary">{split.description}</p>

			{#if split.topics?.length}
				<div class="topic-strip">
					{#each split.topics as topic}
						<span class="badge topic-badge" style="--badge-color: {DOCTRINE_TOPIC_INFO[topic].color}">
							{DOCTRINE_TOPIC_INFO[topic].label}
						</span>
					{/each}
				</div>
			{/if}

			{#if split.context}
				<div class="section">
					<h3>Context</h3>
					<p>{split.context}</p>
				</div>
			{/if}

			{#if split.issue}
				<div class="section">
					<h3>Specific Issue</h3>
					<p>{split.issue}</p>
				</div>
			{/if}

			<div class="section">
				<h3>Doctrinal Decisions By Branch</h3>
				<div class="decision-list">
					{#each pathDecisions as pathDecision}
						<div class="decision-card">
							<div class="decision-head">
								<span class="badge decision-badge">{pathDecision.label}</span>
								<span class="group-count">{pathDecision.participants.length} groups at the split</span>
							</div>
							<p class="decision-text">{pathDecision.decision}</p>
							<div class="subheading">Groups on this branch at the time of the split</div>
							<div class="tags">
								{#if pathDecision.participants.length}
									{#each pathDecision.participants as tradition}
										<span class="tag tradition-tag" style="--tag-color: {tradition.color}">
											{tradition.short_name}
										</span>
									{/each}
								{:else}
									<span class="empty-note">No matching groups in the current dataset were already present by {split.year}.</span>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</aside>
{/if}

<style>
	.detail-panel {
		width: 420px;
		min-width: 350px;
		background: var(--color-bg-secondary);
		border-left: 1px solid var(--color-border);
		display: flex;
		flex-direction: column;
		overflow: hidden;
		flex-shrink: 0;
	}

	.detail-header {
		padding: 1.25rem 1.5rem 1rem;
		border-bottom: 1px solid var(--color-border);
		position: relative;
	}

	.close-btn {
		position: absolute;
		top: 0.75rem;
		right: 1rem;
		font-size: 1.5rem;
		color: var(--color-text-muted);
		width: 32px;
		height: 32px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 4px;
		transition: all 0.15s;
	}

	.close-btn:hover {
		background: var(--color-bg-tertiary);
		color: var(--color-text);
	}

	.split-year {
		font-family: var(--font-display);
		font-size: 0.85rem;
		color: var(--color-accent);
		letter-spacing: 0.05em;
		margin-bottom: 0.25rem;
	}

	.split-title {
		font-size: 1.3rem;
		margin-bottom: 0.75rem;
		padding-right: 2rem;
	}

	.split-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.badge {
		font-family: var(--font-ui);
		font-size: 0.7rem;
		padding: 0.15rem 0.5rem;
		border-radius: 3px;
		border: 1px solid color-mix(in srgb, var(--badge-color, var(--color-text-muted)) 40%, transparent);
		color: var(--badge-color, var(--color-text-secondary));
		background: color-mix(in srgb, var(--badge-color, var(--color-text-muted)) 10%, transparent);
	}

	.split-badge {
		--badge-color: var(--color-accent);
	}

	.parent-badge {
		--badge-color: var(--color-text-muted);
	}

	.decision-badge {
		--badge-color: var(--color-accent-dim);
	}

	.detail-body {
		flex: 1;
		overflow-y: auto;
		padding: 1.25rem 1.5rem;
	}

	.summary {
		font-size: 1.05rem;
		font-weight: 600;
		font-family: var(--font-body);
		color: var(--color-text);
		margin-bottom: 1rem;
		line-height: 1.5;
	}

	.topic-strip {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 0.25rem;
	}

	.topic-badge {
		--badge-color: var(--color-accent-dim);
	}

	.section {
		margin-top: 1.25rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.section h3 {
		font-size: 0.85rem;
		margin-bottom: 0.65rem;
	}

	.section p,
	.decision-text {
		color: var(--color-text-secondary);
		line-height: 1.7;
		font-size: 0.95rem;
	}

	.decision-list {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}

	.decision-card {
		padding: 0.95rem;
		border: 1px solid var(--color-border);
		border-radius: 10px;
		background: color-mix(in srgb, var(--color-bg-card) 85%, transparent);
	}

	.decision-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.65rem;
	}

	.group-count,
	.subheading,
	.empty-note {
		font-family: var(--font-ui);
		font-size: 0.75rem;
		color: var(--color-text-muted);
	}

	.subheading {
		margin: 0.8rem 0 0.45rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.tag {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		padding: 0.2rem 0.5rem;
		border-radius: 999px;
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
	}

	.tradition-tag {
		border: 1px solid color-mix(in srgb, var(--tag-color, var(--color-border-light)) 35%, transparent);
		background: color-mix(in srgb, var(--tag-color, var(--color-bg-tertiary)) 12%, var(--color-bg-tertiary));
		color: color-mix(in srgb, var(--tag-color) 65%, white);
	}
</style>
