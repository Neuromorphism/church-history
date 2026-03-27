<script lang="ts">
	import {
		comparisonTraditionA,
		comparisonTraditionB,
		developerClusterVisualizationStyle,
		developerOptionsEnabled,
		developerBeliefVisualizationStyle,
		developerMatrixVisualizationStyle,
		developerTopologyVisualizationStyle,
		developerVisualizationType,
		developerVisualizationStyle,
		developerLabelDensity,
		developerSplitEmphasis,
		selectedEvent,
		selectedSplit
	} from '$lib/stores';
	import {
		DEVELOPER_BELIEF_VISUALIZATION_INFO,
		DEVELOPER_CLUSTER_VISUALIZATION_INFO,
		DEVELOPER_VISUALIZATION_INFO,
		DEVELOPER_MATRIX_VISUALIZATION_INFO,
		DEVELOPER_TOPOLOGY_VISUALIZATION_INFO,
		DEVELOPER_VISUALIZATION_TYPE_INFO,
		DEVELOPER_LABEL_DENSITY_INFO,
		DEVELOPER_SPLIT_EMPHASIS_INFO
	} from '$lib/types';
	import type {
		DeveloperClusterVisualizationStyle,
		DeveloperBeliefVisualizationStyle,
		DeveloperMatrixVisualizationStyle,
		DeveloperTopologyVisualizationStyle,
		DeveloperVisualizationType,
		DeveloperVisualizationStyle,
		DeveloperLabelDensity,
		DeveloperSplitEmphasis
	} from '$lib/types';

	const visualizationTypes = Object.entries(DEVELOPER_VISUALIZATION_TYPE_INFO) as Array<
		[DeveloperVisualizationType, (typeof DEVELOPER_VISUALIZATION_TYPE_INFO)[DeveloperVisualizationType]]
	>;
	const visualizationStyles = Object.entries(DEVELOPER_VISUALIZATION_INFO) as Array<
		[DeveloperVisualizationStyle, (typeof DEVELOPER_VISUALIZATION_INFO)[DeveloperVisualizationStyle]]
	>;
	const clusterVisualizationStyles = Object.entries(DEVELOPER_CLUSTER_VISUALIZATION_INFO) as Array<
		[
			DeveloperClusterVisualizationStyle,
			(typeof DEVELOPER_CLUSTER_VISUALIZATION_INFO)[DeveloperClusterVisualizationStyle]
		]
	>;
	const matrixVisualizationStyles = Object.entries(DEVELOPER_MATRIX_VISUALIZATION_INFO) as Array<
		[
			DeveloperMatrixVisualizationStyle,
			(typeof DEVELOPER_MATRIX_VISUALIZATION_INFO)[DeveloperMatrixVisualizationStyle]
		]
	>;
	const topologyVisualizationStyles = Object.entries(DEVELOPER_TOPOLOGY_VISUALIZATION_INFO) as Array<
		[
			DeveloperTopologyVisualizationStyle,
			(typeof DEVELOPER_TOPOLOGY_VISUALIZATION_INFO)[DeveloperTopologyVisualizationStyle]
		]
	>;
	const beliefVisualizationStyles = Object.entries(DEVELOPER_BELIEF_VISUALIZATION_INFO) as Array<
		[
			DeveloperBeliefVisualizationStyle,
			(typeof DEVELOPER_BELIEF_VISUALIZATION_INFO)[DeveloperBeliefVisualizationStyle]
		]
	>;
	const labelDensities = Object.entries(DEVELOPER_LABEL_DENSITY_INFO) as Array<
		[DeveloperLabelDensity, (typeof DEVELOPER_LABEL_DENSITY_INFO)[DeveloperLabelDensity]]
	>;
	const splitEmphases = Object.entries(DEVELOPER_SPLIT_EMPHASIS_INFO) as Array<
		[DeveloperSplitEmphasis, (typeof DEVELOPER_SPLIT_EMPHASIS_INFO)[DeveloperSplitEmphasis]]
	>;

	function resetDeveloperOptions() {
		$developerVisualizationType = 'timeline';
		$developerVisualizationStyle = 'lineage-lines';
		$developerClusterVisualizationStyle = 'lineage-clusters';
		$developerMatrixVisualizationStyle = 'split-matrix';
		$developerTopologyVisualizationStyle = 'split-web';
		$developerBeliefVisualizationStyle = 'doctrine-matrix';
		$developerLabelDensity = 'balanced';
		$developerSplitEmphasis = 'structural';
	}

	function activeMainVisualizationInfo() {
		if ($developerVisualizationType === 'cluster') {
			return DEVELOPER_CLUSTER_VISUALIZATION_INFO[$developerClusterVisualizationStyle];
		}

		if ($developerVisualizationType === 'matrix') {
			return DEVELOPER_MATRIX_VISUALIZATION_INFO[$developerMatrixVisualizationStyle];
		}

		if ($developerVisualizationType === 'topology') {
			return DEVELOPER_TOPOLOGY_VISUALIZATION_INFO[$developerTopologyVisualizationStyle];
		}

		return DEVELOPER_VISUALIZATION_INFO[$developerVisualizationStyle];
	}

	let beliefViewStatus = $derived.by(() => {
		const activeLabel = DEVELOPER_BELIEF_VISUALIZATION_INFO[$developerBeliefVisualizationStyle].label;
		if (!$comparisonTraditionA || !$comparisonTraditionB) {
			return `${activeLabel} appears after you choose Tradition A and Tradition B in Compare.`;
		}

		if ($selectedSplit) {
			return `A split detail is open. Close it to return to ${activeLabel}.`;
		}

		if ($selectedEvent) {
			return `An event detail is open. Close it to return to ${activeLabel}.`;
		}

		return `${activeLabel} is active in the comparison panel.`;
	});
	let activeMainVisualization = $derived(activeMainVisualizationInfo());
</script>

{#if $developerOptionsEnabled}
	<div class="developer-bar">
		<div class="developer-intro">
			<span class="developer-badge">Developer Options</span>
			<div class="developer-copy">
				<strong>Temporary experimental controls.</strong>
				<span>{DEVELOPER_VISUALIZATION_TYPE_INFO[$developerVisualizationType].note}</span>
				<span>{activeMainVisualization.note}</span>
				<span>{DEVELOPER_BELIEF_VISUALIZATION_INFO[$developerBeliefVisualizationStyle].note}</span>
				<span>{beliefViewStatus}</span>
			</div>
		</div>

		<div class="developer-controls">
			<label class="control">
				<span class="control-label">Type</span>
				<select
					class="control-select"
					value={$developerVisualizationType}
					onchange={(event) =>
						($developerVisualizationType = (event.target as HTMLSelectElement)
							.value as DeveloperVisualizationType)}
				>
					{#each visualizationTypes as [value, info]}
						<option value={value}>{info.label}</option>
					{/each}
				</select>
			</label>

			<label class="control">
				<span class="control-label">Style</span>
				<select
					class="control-select"
					value={$developerVisualizationType === 'cluster'
						? $developerClusterVisualizationStyle
						: $developerVisualizationType === 'matrix'
							? $developerMatrixVisualizationStyle
							: $developerVisualizationType === 'topology'
								? $developerTopologyVisualizationStyle
								: $developerVisualizationStyle}
					onchange={(event) => {
						const value = (event.target as HTMLSelectElement).value;
						if ($developerVisualizationType === 'cluster') {
							$developerClusterVisualizationStyle = value as DeveloperClusterVisualizationStyle;
						} else if ($developerVisualizationType === 'matrix') {
							$developerMatrixVisualizationStyle = value as DeveloperMatrixVisualizationStyle;
						} else if ($developerVisualizationType === 'topology') {
							$developerTopologyVisualizationStyle = value as DeveloperTopologyVisualizationStyle;
						} else {
							$developerVisualizationStyle = value as DeveloperVisualizationStyle;
						}
					}}
				>
					{#if $developerVisualizationType === 'cluster'}
						{#each clusterVisualizationStyles as [value, info]}
							<option value={value}>{info.label}</option>
						{/each}
					{:else if $developerVisualizationType === 'matrix'}
						{#each matrixVisualizationStyles as [value, info]}
							<option value={value}>{info.label}</option>
						{/each}
					{:else if $developerVisualizationType === 'topology'}
						{#each topologyVisualizationStyles as [value, info]}
							<option value={value}>{info.label}</option>
						{/each}
					{:else}
						{#each visualizationStyles as [value, info]}
							<option value={value}>{info.label}</option>
						{/each}
					{/if}
				</select>
			</label>

			<label class="control">
				<span class="control-label">Belief View</span>
				<select
					class="control-select"
					value={$developerBeliefVisualizationStyle}
					onchange={(event) =>
						($developerBeliefVisualizationStyle = (event.target as HTMLSelectElement)
							.value as DeveloperBeliefVisualizationStyle)}
				>
					{#each beliefVisualizationStyles as [value, info]}
						<option value={value}>{info.label}</option>
					{/each}
				</select>
			</label>

			<label class="control">
				<span class="control-label">Event Labels</span>
				<select
					class="control-select"
					value={$developerLabelDensity}
					onchange={(event) =>
						($developerLabelDensity = (event.target as HTMLSelectElement)
							.value as DeveloperLabelDensity)}
				>
					{#each labelDensities as [value, info]}
						<option value={value}>{info.label}</option>
					{/each}
				</select>
			</label>

			<label class="control">
				<span class="control-label">Split Emphasis</span>
				<select
					class="control-select"
					value={$developerSplitEmphasis}
					onchange={(event) =>
						($developerSplitEmphasis = (event.target as HTMLSelectElement)
							.value as DeveloperSplitEmphasis)}
				>
					{#each splitEmphases as [value, info]}
						<option value={value}>{info.label}</option>
					{/each}
				</select>
			</label>

			<button class="reset-btn" onclick={resetDeveloperOptions}>Reset</button>
		</div>
	</div>
{/if}

<style>
	.developer-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.45rem 1.5rem;
		background:
			linear-gradient(90deg, color-mix(in srgb, #8b5cf6 12%, var(--color-bg-secondary)), var(--color-bg-secondary)),
			var(--color-bg-secondary);
		border-bottom: 1px solid color-mix(in srgb, var(--color-border) 82%, #8b5cf6);
		flex-shrink: 0;
	}

	.developer-intro {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
	}

	.developer-badge {
		flex-shrink: 0;
		font-family: var(--font-ui);
		font-size: 0.68rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		padding: 0.22rem 0.45rem;
		border-radius: 999px;
		background: color-mix(in srgb, #8b5cf6 18%, transparent);
		border: 1px solid color-mix(in srgb, #8b5cf6 35%, transparent);
		color: #c4b5fd;
	}

	.developer-copy {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		min-width: 0;
	}

	.developer-copy strong {
		font-family: var(--font-ui);
		font-size: 0.76rem;
		color: var(--color-text);
	}

	.developer-copy span {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		color: var(--color-text-secondary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.developer-controls {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
		justify-content: flex-end;
	}

	.control {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.control-label {
		font-family: var(--font-ui);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
		white-space: nowrap;
	}

	.control-select {
		padding: 0.26rem 0.5rem;
		border-radius: 5px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text);
		font-family: var(--font-ui);
		font-size: 0.73rem;
		min-width: 134px;
		outline: none;
	}

	.control-select:focus {
		border-color: #8b5cf6;
	}

	.reset-btn {
		font-family: var(--font-ui);
		font-size: 0.72rem;
		padding: 0.32rem 0.55rem;
		border-radius: 999px;
		border: 1px solid var(--color-border);
		background: color-mix(in srgb, #8b5cf6 10%, transparent);
		color: var(--color-text-secondary);
		transition: all 0.15s;
	}

	.reset-btn:hover {
		border-color: #8b5cf6;
		color: var(--color-text);
	}

	@media (max-width: 1100px) {
		.developer-bar {
			flex-direction: column;
			align-items: stretch;
		}

		.developer-controls {
			justify-content: flex-start;
		}
	}

	@media (max-width: 720px) {
		.developer-controls {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.control {
			flex-direction: column;
			align-items: flex-start;
		}
	}
</style>
