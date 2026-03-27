<script lang="ts">
	import { developerVisualizationType } from '$lib/stores';
	import Timeline from '$lib/components/Timeline.svelte';
	import ClusterVisualization from '$lib/components/ClusterVisualization.svelte';
	import MatrixVisualization from '$lib/components/MatrixVisualization.svelte';
	import TopologyVisualization from '$lib/components/TopologyVisualization.svelte';
</script>

{#if $developerVisualizationType === 'cluster'}
	<ClusterVisualization />
{:else if $developerVisualizationType === 'matrix'}
	<MatrixVisualization />
{:else if $developerVisualizationType === 'topology'}
	<TopologyVisualization />
{:else}
	<Timeline />
{/if}
