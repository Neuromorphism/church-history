<script lang="ts">
	import {
		comparisonTraditionA,
		comparisonTraditionB,
		doctrineLoadError,
		doctrineReference,
		selectedGeographyLens,
		selectedEvent,
		selectedSplit,
		splits,
		traditions
	} from '$lib/stores';
	import { DOCTRINE_TOPIC_INFO } from '$lib/types';
	import type { DoctrineTopic as SplitDoctrineTopic, Split, Tradition } from '$lib/types';
	import {
		buildPathLabelMap,
		getTraditionSplitHistory,
		type TraditionSplitDecision
	} from '$lib/lineage';
	import { buildDoctrineComparisonModel } from '$lib/doctrine-compare';
	import DoctrineCompareView from '$lib/components/DoctrineCompareView.svelte';

	interface CompareRow {
		split: Split;
		aDecision: TraditionSplitDecision;
		bDecision: TraditionSplitDecision;
	}

	interface CompareData {
		shared: CompareRow[];
		differences: CompareRow[];
		firstDivergence: CompareRow | null;
		topicCounts: Array<{ topic: SplitDoctrineTopic; count: number }>;
	}

	function clearComparison() {
		$comparisonTraditionA = null;
		$comparisonTraditionB = null;
	}

	function openSplitDetail(split: Split) {
		$selectedEvent = null;
		$selectedSplit = split;
	}

	function buildCompareData(
		traditionA: Tradition | null,
		traditionB: Tradition | null,
		splitList: Split[]
	): CompareData | null {
		if (!traditionA || !traditionB) return null;

		const historyA = getTraditionSplitHistory(traditionA, splitList, { includeInherited: true });
		const historyB = getTraditionSplitHistory(traditionB, splitList, { includeInherited: true });

		const shared: CompareRow[] = [];
		const differences: CompareRow[] = [];

		for (let index = 0; index < historyA.length; index += 1) {
			const aDecision = historyA[index];
			const bDecision = historyB[index];
			const bothEncountered = aDecision.encountered && bDecision.encountered;
			const sameDecision = bothEncountered && aDecision.resultingPathId === bDecision.resultingPathId;

			if (sameDecision) {
				shared.push({ split: aDecision.split, aDecision, bDecision });
			} else if (aDecision.encountered || bDecision.encountered) {
				differences.push({ split: aDecision.split, aDecision, bDecision });
			}
		}

		const counts = new Map<SplitDoctrineTopic, number>();
		for (const row of differences) {
			for (const topic of row.split.topics ?? []) {
				counts.set(topic, (counts.get(topic) ?? 0) + 1);
			}
		}

		return {
			shared,
			differences,
			firstDivergence: differences.find((row) => row.aDecision.encountered && row.bDecision.encountered) ?? differences[0] ?? null,
			topicCounts: [...counts.entries()]
				.map(([topic, count]) => ({ topic, count }))
				.sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic))
		};
	}

	function getDecisionSummary(
		tradition: Tradition,
		decision: TraditionSplitDecision,
		pathLabelMap: Map<string, string>
	): { label: string; text: string } {
		if (decision.encountered) {
			if (decision.inherited) {
				const branchLabel = decision.resultingPathLabel ?? 'recorded branch';
				return {
					label: `Inherited ${branchLabel}`,
					text: `${tradition.short_name} had not yet emerged as a distinct communion, but its later lineage inherits the ${branchLabel.toLowerCase()} branch at this point.`
				};
			}

			return {
				label: decision.resultingPathLabel ?? 'Branch recorded',
				text:
					decision.decisionText ??
					`${tradition.short_name} followed the ${decision.resultingPathLabel ?? 'recorded'} branch at this split.`
			};
		}

		if (decision.priorPathId) {
			const priorBranch = pathLabelMap.get(decision.priorPathId) ?? decision.priorPathId;
			return {
				label: 'Already elsewhere',
				text:
					tradition.start_year > decision.split.year
						? `${tradition.short_name} had not yet emerged as a distinct communion, and its later lineage was already on the ${priorBranch} branch when this development occurred.`
						: `${tradition.short_name} was already on the ${priorBranch} branch when this later development occurred.`
			};
		}

		return {
			label: 'Not yet present',
			text: `${tradition.short_name} had not yet emerged by ${decision.split.year}.`
		};
	}

	let topicFilter = $state<SplitDoctrineTopic | null>(null);
	let traditionMap = $derived(new Map($traditions.map((tradition) => [tradition.id, tradition])));
	let traditionA = $derived($comparisonTraditionA ? (traditionMap.get($comparisonTraditionA) ?? null) : null);
	let traditionB = $derived($comparisonTraditionB ? (traditionMap.get($comparisonTraditionB) ?? null) : null);
	let pathLabelMap = $derived(buildPathLabelMap($splits));
	let compareData = $derived(buildCompareData(traditionA, traditionB, $splits));
	let doctrineModel = $derived(
		buildDoctrineComparisonModel($doctrineReference, traditionA, traditionB, $splits, $selectedGeographyLens)
	);
	let filteredDifferences = $derived(
		compareData
			? compareData.differences.filter((row) =>
					topicFilter ? (row.split.topics ?? []).includes(topicFilter) : true
				)
			: []
	);
</script>

{#if traditionA && traditionB}
	<aside class="detail-panel">
		<div class="detail-header">
			<button class="close-btn" onclick={clearComparison} aria-label="Clear comparison">&times;</button>
			<div class="compare-kicker">Tradition Comparison</div>
			<h2 class="compare-title">{traditionA.short_name} vs {traditionB.short_name}</h2>
			<div class="compare-meta">
				<span class="tradition-pill" style="--pill-color: {traditionA.color}">{traditionA.short_name}</span>
				<span class="compare-divider">vs</span>
				<span class="tradition-pill" style="--pill-color: {traditionB.color}">{traditionB.short_name}</span>
			</div>
		</div>

		<div class="detail-body">
			{#if traditionA.id === traditionB.id}
				<div class="summary-card">
					<h3>Same Tradition Selected</h3>
					<p>Pick two different traditions to see accumulated doctrinal differences across their development paths.</p>
				</div>
			{:else if compareData}
				<div class="summary-card">
					<h3>How To Investigate</h3>
					<p>
						Start with the first divergence, then scan later branch-specific developments. Use the topic chips below to narrow the comparison to themes such as authority, sacraments, or worship.
					</p>
					<p class="summary-line">
						Earlier rows can reflect inherited lineage, not only decisions made after a tradition became a separate communion.
					</p>
					{#if compareData.firstDivergence}
						<p>
							First direct divergence: <strong>{compareData.firstDivergence.split.title}</strong> ({compareData.firstDivergence.split.year})
						</p>
					{/if}
					<p class="summary-line">
						Shared inherited decisions: <strong>{compareData.shared.length}</strong> · Accumulated differences: <strong>{compareData.differences.length}</strong>
					</p>
				</div>

				<div class="section">
					<h3>Topical Entry Points</h3>
					<div class="topic-chips">
						<button class="topic-chip" class:active={topicFilter === null} onclick={() => (topicFilter = null)}>
							All topics
						</button>
						{#each compareData.topicCounts as topic}
							<button
								class="topic-chip"
								class:active={topicFilter === topic.topic}
								style="--topic-color: {DOCTRINE_TOPIC_INFO[topic.topic].color}"
								onclick={() => (topicFilter = topicFilter === topic.topic ? null : topic.topic)}
							>
								{DOCTRINE_TOPIC_INFO[topic.topic].label} ({topic.count})
							</button>
						{/each}
					</div>
				</div>

				<div class="section">
					<h3>Belief Visualization</h3>
					{#if doctrineModel}
						<DoctrineCompareView model={doctrineModel} />
					{:else if $doctrineLoadError}
						<div class="summary-card">
							<p>{$doctrineLoadError}</p>
						</div>
					{:else}
						<div class="summary-card">
							<p>No compiled doctrine atlas coverage exists yet for this pair.</p>
						</div>
					{/if}
				</div>

				<div class="section">
					<h3>Accumulated Differences</h3>
					<div class="compare-list">
						{#if filteredDifferences.length}
							{#each filteredDifferences as row}
								{@const summaryA = getDecisionSummary(traditionA, row.aDecision, pathLabelMap)}
								{@const summaryB = getDecisionSummary(traditionB, row.bDecision, pathLabelMap)}
								<div class="compare-card">
									<div class="compare-card-head">
										<div>
											<div class="compare-year">{row.split.year} AD</div>
											<h4>{row.split.title}</h4>
										</div>
										<div class="topic-badges">
											{#each row.split.topics ?? [] as topic}
												<span class="badge topic-badge" style="--badge-color: {DOCTRINE_TOPIC_INFO[topic].color}">
													{DOCTRINE_TOPIC_INFO[topic].label}
												</span>
											{/each}
										</div>
									</div>
									{#if row.split.issue}
										<p class="issue-text">{row.split.issue}</p>
									{/if}
									<div class="decision-columns">
										<div class="decision-column">
											<div class="decision-label" style="--label-color: {traditionA.color}">{traditionA.short_name}</div>
											<div class="decision-branch">{summaryA.label}</div>
											<p>{summaryA.text}</p>
										</div>
										<div class="decision-column">
											<div class="decision-label" style="--label-color: {traditionB.color}">{traditionB.short_name}</div>
											<div class="decision-branch">{summaryB.label}</div>
											<p>{summaryB.text}</p>
										</div>
									</div>
									<div class="compare-actions">
										<button class="inspect-btn" onclick={() => openSplitDetail(row.split)}>
											Inspect split detail
										</button>
									</div>
								</div>
							{/each}
						{:else}
							<div class="summary-card">
								<p>No accumulated differences match the current topic filter.</p>
							</div>
						{/if}
					</div>
				</div>

				{#if compareData.shared.length}
					<div class="section">
						<h3>Shared Inheritance Before Divergence</h3>
						<div class="shared-list">
							{#each compareData.shared as row}
								<div class="shared-row">
									<span class="shared-year">{row.split.year}</span>
									<span>{row.split.title}</span>
									<span class="shared-branch">{row.aDecision.resultingPathLabel}</span>
								</div>
							{/each}
						</div>
					</div>
				{/if}
			{/if}
		</div>
	</aside>
{/if}

<style>
	.detail-panel {
		width: 460px;
		min-width: 380px;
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

	.compare-kicker {
		font-family: var(--font-ui);
		font-size: 0.75rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--color-accent);
		margin-bottom: 0.25rem;
	}

	.compare-title {
		font-size: 1.35rem;
		margin-bottom: 0.75rem;
		padding-right: 2rem;
	}

	.compare-meta {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.tradition-pill {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		padding: 0.18rem 0.55rem;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--pill-color) 38%, transparent);
		background: color-mix(in srgb, var(--pill-color) 14%, transparent);
		color: color-mix(in srgb, var(--pill-color) 72%, white);
	}

	.compare-divider {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
	}

	.detail-body {
		flex: 1;
		overflow-y: auto;
		padding: 1.25rem 1.5rem;
	}

	.summary-card,
	.compare-card {
		padding: 0.95rem;
		border: 1px solid var(--color-border);
		border-radius: 10px;
		background: color-mix(in srgb, var(--color-bg-card) 85%, transparent);
	}

	.summary-card h3,
	.section h3 {
		font-size: 0.88rem;
		margin-bottom: 0.65rem;
	}

	.summary-card p,
	.decision-column p,
	.issue-text {
		color: var(--color-text-secondary);
		line-height: 1.7;
		font-size: 0.94rem;
	}

	.summary-line {
		margin-top: 0.5rem;
	}

	.section {
		margin-top: 1.25rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.topic-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.topic-chip {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		padding: 0.25rem 0.55rem;
		border: 1px solid var(--color-border);
		border-radius: 999px;
		background: var(--color-bg-tertiary);
		transition: all 0.15s;
	}

	.topic-chip.active {
		border-color: var(--topic-color, var(--color-accent));
		background: color-mix(in srgb, var(--topic-color, var(--color-accent)) 16%, transparent);
		color: var(--topic-color, var(--color-accent));
	}

	.compare-list {
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}

	.compare-card-head {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.6rem;
	}

	.compare-card h4 {
		font-size: 1rem;
		color: var(--color-text);
	}

	.issue-text {
		margin-top: 0.3rem;
	}

	.compare-year {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-accent);
		margin-bottom: 0.2rem;
	}

	.topic-badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		justify-content: flex-end;
	}

	.badge {
		font-family: var(--font-ui);
		font-size: 0.68rem;
		padding: 0.14rem 0.45rem;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--badge-color, var(--color-text-muted)) 40%, transparent);
		color: var(--badge-color, var(--color-text-secondary));
		background: color-mix(in srgb, var(--badge-color, var(--color-text-muted)) 10%, transparent);
	}

	.decision-columns {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
		margin-top: 0.8rem;
	}

	.decision-column {
		padding: 0.8rem;
		border-radius: 8px;
		background: color-mix(in srgb, var(--color-bg-tertiary) 88%, transparent);
	}

	.decision-label {
		font-family: var(--font-ui);
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--label-color);
		margin-bottom: 0.35rem;
	}

	.decision-branch {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
		margin-bottom: 0.45rem;
	}

	.compare-actions {
		margin-top: 0.85rem;
		display: flex;
		justify-content: flex-end;
	}

	.inspect-btn {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		padding: 0.35rem 0.65rem;
		border-radius: 999px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
		transition: all 0.15s;
	}

	.inspect-btn:hover {
		border-color: var(--color-accent-dim);
		color: var(--color-text);
	}

	.shared-list {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}

	.shared-row {
		display: grid;
		grid-template-columns: 56px 1fr auto;
		gap: 0.75rem;
		font-family: var(--font-ui);
		font-size: 0.76rem;
		color: var(--color-text-secondary);
	}

	.shared-year {
		color: var(--color-accent);
	}

	.shared-branch {
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
</style>
