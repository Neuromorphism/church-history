<script lang="ts">
	import { onMount } from 'svelte';
	import {
		comparisonTraditionA,
		comparisonTraditionB,
		detailTraditions,
		developerBeliefVisualizationStyle,
		doctrineLoadError,
		doctrineReference,
		events,
		splits,
		traditions,
		selectedEvent,
		selectedSplit
	} from '$lib/stores';
	import { DEVELOPER_BELIEF_VISUALIZATION_INFO } from '$lib/types';
	import { loadChurchData } from '$lib/data';
	import { loadDoctrineReference } from '$lib/doctrine';
	import Header from '$lib/components/Header.svelte';
	import DeveloperBar from '$lib/components/DeveloperBar.svelte';
	import EraBar from '$lib/components/EraBar.svelte';
	import FilterBar from '$lib/components/FilterBar.svelte';
	import GeographyLensBar from '$lib/components/GeographyLensBar.svelte';
	import MainVisualization from '$lib/components/MainVisualization.svelte';
	import EventDetail from '$lib/components/EventDetail.svelte';
	import SplitDetail from '$lib/components/SplitDetail.svelte';
	import TraditionCompare from '$lib/components/TraditionCompare.svelte';
	import MiniMap from '$lib/components/MiniMap.svelte';

	let loading = $state(true);
	let error = $state('');

	onMount(async () => {
		try {
			const [historyResult, doctrineResult] = await Promise.allSettled([
				loadChurchData(),
				loadDoctrineReference()
			]);

			if (historyResult.status === 'rejected') {
				throw historyResult.reason;
			}

			$events = historyResult.value.events;
			$splits = historyResult.value.splits;
			$traditions = historyResult.value.traditions;
			$detailTraditions = historyResult.value.detailTraditions;

			if (doctrineResult.status === 'fulfilled') {
				$doctrineReference = doctrineResult.value;
				$doctrineLoadError = '';
			} else {
				$doctrineReference = null;
				$doctrineLoadError = 'Doctrine atlas failed to load. Split-history comparison still works.';
				console.error('Failed to load doctrine reference:', doctrineResult.reason);
			}

			loading = false;
		} catch (e) {
			error = 'Failed to load church history data. Please refresh the page.';
			loading = false;
			console.error('Failed to load data:', e);
		}
	});
</script>

<div class="app">
	{#if loading}
		<div class="loading">
			<div class="loading-cross">✝</div>
			<h2>Loading Church History...</h2>
			<p>Preparing 2,000 years of history</p>
		</div>
	{:else if error}
		<div class="error">
			<h2>Error</h2>
			<p>{error}</p>
		</div>
	{:else}
		<Header />
		<DeveloperBar />
		<EraBar />
		<FilterBar />
		<GeographyLensBar />
		<div class="main-area">
			<MainVisualization />
			{#if $selectedSplit}
				<SplitDetail />
			{:else if $selectedEvent}
				<EventDetail />
			{:else if $comparisonTraditionA && $comparisonTraditionB}
				<TraditionCompare />
			{:else}
				<aside class="empty-panel">
					<div class="empty-kicker">Belief View</div>
					<h2>{DEVELOPER_BELIEF_VISUALIZATION_INFO[$developerBeliefVisualizationStyle].label}</h2>
					<p>
						Pick <strong>Tradition A</strong> and <strong>Tradition B</strong> in the Compare controls
						to open the doctrine panel and switch between the belief visualizations.
					</p>
					<p class="empty-note">
						If you open an event or split detail, that panel temporarily replaces the belief view until
						you close it.
					</p>
				</aside>
			{/if}
		</div>
		<MiniMap />
	{/if}
</div>

<style>
	.app {
		height: 100vh;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.main-area {
		flex: 1;
		display: flex;
		overflow: hidden;
		min-height: 0;
	}

	.loading {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1rem;
	}

	.loading-cross {
		font-size: 3rem;
		color: var(--color-accent);
		animation: pulse 2s ease-in-out infinite;
	}

	.loading h2 {
		font-size: 1.5rem;
	}

	.loading p {
		color: var(--color-text-muted);
		font-style: italic;
	}

	@keyframes pulse {
		0%, 100% { opacity: 0.4; transform: scale(1); }
		50% { opacity: 1; transform: scale(1.1); }
	}

	.error {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
	}

	.error h2 {
		color: #dc2626;
	}

	.error p {
		color: var(--color-text-secondary);
	}

	.empty-panel {
		width: min(30rem, 42vw);
		min-width: 20rem;
		border-left: 1px solid var(--color-border);
		padding: 1.15rem;
		background:
			linear-gradient(180deg, color-mix(in srgb, var(--color-bg-card) 92%, transparent), transparent),
			var(--color-bg-secondary);
		overflow-y: auto;
	}

	.empty-kicker,
	.empty-note {
		font-family: var(--font-ui);
	}

	.empty-kicker {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--color-accent);
		margin-bottom: 0.3rem;
	}

	.empty-panel h2 {
		font-size: 1.05rem;
		margin-bottom: 0.75rem;
	}

	.empty-panel p {
		font-size: 0.92rem;
		line-height: 1.7;
		color: var(--color-text-secondary);
	}

	.empty-note {
		margin-top: 0.75rem;
		font-size: 0.76rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	@media (max-width: 960px) {
		.empty-panel {
			display: none;
		}
	}
</style>
