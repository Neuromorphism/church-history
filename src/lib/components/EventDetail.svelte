<script lang="ts">
	import { selectedEvent, perspective, events, viewStart, viewEnd } from '$lib/stores';
	import { ERA_INFO, CATEGORY_INFO, PERSPECTIVE_INFO } from '$lib/types';
	import type { ChurchEvent } from '$lib/types';

	function close() {
		$selectedEvent = null;
	}

	function navigateToEvent(id: string) {
		const target = $events.find((e) => e.id === id);
		if (target) {
			$selectedEvent = target;
			// Center view on this event
			const range = $viewEnd - $viewStart;
			$viewStart = target.year - range / 2;
			$viewEnd = target.year + range / 2;
		}
	}

	function getRelatedEvent(id: string): ChurchEvent | undefined {
		return $events.find((e) => e.id === id);
	}

	let event = $derived($selectedEvent);
	let eraInfo = $derived(event ? ERA_INFO[event.era] : null);
	let catInfo = $derived(event ? CATEGORY_INFO[event.category] : null);
	let perspectiveText = $derived(event?.perspectives?.[$perspective] || event?.perspectives?.neutral || '');
	let hasPerspective = $derived(event?.perspectives && Object.keys(event.perspectives).length > 1);
</script>

{#if event}
	<aside class="detail-panel">
		<div class="detail-header">
			<button class="close-btn" onclick={close} aria-label="Close detail panel">&times;</button>
			<div class="event-year">
				{event.year}{event.year_end ? `–${event.year_end}` : ''} AD
			</div>
			<h2 class="event-title">{event.title}</h2>
			<div class="event-meta">
				{#if eraInfo}
					<span class="badge era-badge" style="--badge-color: {eraInfo.color}">{eraInfo.label}</span>
				{/if}
				{#if catInfo}
					<span class="badge cat-badge" style="--badge-color: {catInfo.color}">
						{catInfo.icon} {catInfo.label}
					</span>
				{/if}
				<span class="badge location-badge">{event.location}</span>
			</div>
			<div class="importance">
				{#each Array(5) as _, i}
					<span class="star" class:filled={i < event.importance}>★</span>
				{/each}
			</div>
		</div>

		<div class="detail-body">
			<p class="summary">{event.summary}</p>

			<div class="description">
				{#each event.description.split('\n\n') as paragraph}
					<p>{paragraph}</p>
				{/each}
			</div>

			{#if hasPerspective}
				<div class="perspectives-section">
					<h3>Tradition Perspectives</h3>
					{#if event.perspectives?.protestant}
						<div class="perspective-view">
							<span class="p-label" style="color: {PERSPECTIVE_INFO.protestant.color}">Protestant:</span>
							<p>{event.perspectives.protestant}</p>
						</div>
					{/if}
					{#if event.perspectives?.catholic}
						<div class="perspective-view">
							<span class="p-label" style="color: {PERSPECTIVE_INFO.catholic.color}">Catholic:</span>
							<p>{event.perspectives.catholic}</p>
						</div>
					{/if}
					{#if event.perspectives?.orthodox}
						<div class="perspective-view">
							<span class="p-label" style="color: {PERSPECTIVE_INFO.orthodox.color}">Orthodox:</span>
							<p>{event.perspectives.orthodox}</p>
						</div>
					{/if}
				</div>
			{/if}

			{#if event.figures?.length}
				<div class="section">
					<h3>Key Figures</h3>
					<div class="tags">
						{#each event.figures as figure}
							<span class="tag figure-tag">{figure}</span>
						{/each}
					</div>
				</div>
			{/if}

			{#if event.related?.length}
				<div class="section">
					<h3>Related Events</h3>
					<div class="related-list">
						{#each event.related as relId}
							{@const rel = getRelatedEvent(relId)}
							{#if rel}
								<button class="related-event" onclick={() => navigateToEvent(relId)}>
									<span class="rel-year">{rel.year}</span>
									<span class="rel-title">{rel.title}</span>
								</button>
							{/if}
						{/each}
					</div>
				</div>
			{/if}

			{#if event.tags?.length}
				<div class="section">
					<h3>Tags</h3>
					<div class="tags">
						{#each event.tags as tag}
							<span class="tag">{tag}</span>
						{/each}
					</div>
				</div>
			{/if}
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

	.event-year {
		font-family: var(--font-display);
		font-size: 0.85rem;
		color: var(--color-accent);
		letter-spacing: 0.05em;
		margin-bottom: 0.25rem;
	}

	.event-title {
		font-size: 1.3rem;
		margin-bottom: 0.75rem;
		padding-right: 2rem;
	}

	.event-meta {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 0.5rem;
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

	.location-badge {
		--badge-color: var(--color-text-muted);
	}

	.importance {
		display: flex;
		gap: 2px;
	}

	.star {
		font-size: 0.85rem;
		color: var(--color-border-light);
	}

	.star.filled {
		color: var(--color-accent);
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

	.description p {
		margin-bottom: 0.85rem;
		color: var(--color-text-secondary);
		line-height: 1.7;
		font-size: 0.95rem;
	}

	.perspectives-section {
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.perspectives-section h3 {
		font-size: 0.85rem;
		margin-bottom: 0.75rem;
	}

	.perspective-view {
		margin-bottom: 0.75rem;
	}

	.p-label {
		font-family: var(--font-ui);
		font-size: 0.75rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		display: block;
		margin-bottom: 0.25rem;
	}

	.perspective-view p {
		font-size: 0.9rem;
		color: var(--color-text-secondary);
		line-height: 1.6;
	}

	.section {
		margin-top: 1.25rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--color-border);
	}

	.section h3 {
		font-size: 0.85rem;
		margin-bottom: 0.5rem;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.tag {
		font-family: var(--font-ui);
		font-size: 0.7rem;
		padding: 0.15rem 0.5rem;
		background: var(--color-bg-tertiary);
		border: 1px solid var(--color-border);
		border-radius: 3px;
		color: var(--color-text-secondary);
	}

	.figure-tag {
		border-color: var(--color-accent-dim);
		color: var(--color-accent);
	}

	.related-list {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}

	.related-event {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.4rem 0.6rem;
		background: var(--color-bg-tertiary);
		border: 1px solid var(--color-border);
		border-radius: 4px;
		text-align: left;
		transition: all 0.15s;
	}

	.related-event:hover {
		border-color: var(--color-accent-dim);
		background: var(--color-bg-card);
	}

	.rel-year {
		font-family: var(--font-display);
		font-size: 0.75rem;
		color: var(--color-accent);
		white-space: nowrap;
	}

	.rel-title {
		font-family: var(--font-ui);
		font-size: 0.8rem;
		color: var(--color-text-secondary);
	}

	@media (max-width: 768px) {
		.detail-panel {
			position: fixed;
			top: 0;
			right: 0;
			bottom: 0;
			width: 100%;
			max-width: 420px;
			z-index: 200;
			box-shadow: -4px 0 20px rgba(0, 0, 0, 0.5);
		}
	}
</style>
