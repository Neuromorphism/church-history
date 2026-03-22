<script lang="ts">
	import '../app.css';
	let { children } = $props();
</script>

<svelte:head>
	<title>Church History Timeline — From Christ to Today</title>
	<meta name="description" content="An interactive timeline of Christian church history from 30 AD to the present day" />
</svelte:head>

{@render children()}
