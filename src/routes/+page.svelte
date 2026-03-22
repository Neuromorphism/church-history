<script lang="ts">
	import { onMount } from 'svelte';
	import { events, splits, traditions, selectedEvent } from '$lib/stores';
	import { loadChurchData } from '$lib/data';
	import Header from '$lib/components/Header.svelte';
	import EraBar from '$lib/components/EraBar.svelte';
	import FilterBar from '$lib/components/FilterBar.svelte';
	import Timeline from '$lib/components/Timeline.svelte';
	import EventDetail from '$lib/components/EventDetail.svelte';
	import MiniMap from '$lib/components/MiniMap.svelte';
	import StreamView from '$lib/components/StreamView.svelte';

	let loading = $state(true);
	let error = $state('');

	onMount(async () => {
		try {
			const data = await loadChurchData();
			$events = data.events;
			$splits = data.splits;
			$traditions = data.traditions;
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
		<EraBar />
		<FilterBar />
		<div class="main-area">
			<Timeline />
			{#if $selectedEvent}
				<EventDetail />
			{/if}
		</div>
		<StreamView />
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
</style>
