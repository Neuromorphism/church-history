<script lang="ts">
	import type { DoctrineSemanticModel, DoctrineTraditionTensorProfile } from '$lib/doctrine-visualization';

	let { semantic, activeTopicId, onSelectTopic } = $props<{
		semantic: DoctrineSemanticModel;
		activeTopicId: string | null;
		onSelectTopic: (topicId: string) => void;
	}>();

	const profiles = $derived([semantic.traditionProfiles.a, semantic.traditionProfiles.b]);

	function relationLabel(relation: string): string {
		if (relation === 'shared') return 'shared';
		if (relation === 'near') return 'near';
		if (relation === 'different') return 'different';
		return 'missing';
	}

	function topicFor(profile: DoctrineTraditionTensorProfile, topicId: string) {
		return profile.topics.find((topic) => topic.id === topicId) ?? null;
	}
</script>

<div class="tensor-view">
	<div class="profile-grid">
		{#each profiles as profile}
			<section class="profile-card" style={`--profile-color:${profile.color}`}>
				<div class="profile-head">
					<div>
						<div class="profile-kicker">Identity Tensor</div>
						<h4>{profile.shortName}</h4>
					</div>
					<div class="origin-pill">{profile.originLabel}</div>
				</div>

				<p class="profile-note">{profile.originNote}</p>
				<p class="profile-meta">
					<strong>Institution:</strong>
					{profile.institutionType}
				</p>
				<p class="profile-meta">
					<strong>Worship:</strong>
					{profile.worshipStyle}
				</p>

				<div class="tag-row">
					{#each profile.descriptorTags as tag}
						<span class="tag">{tag}</span>
					{/each}
				</div>

				<div class="axis-list">
					{#each profile.axes as axis}
						<div class="axis-row">
							<div class="axis-copy">
								<span class="axis-label">{axis.label}</span>
								<span class="axis-detail">{axis.detail}</span>
							</div>
							<div class="axis-meter">
								<div class="axis-track"></div>
								<div class="axis-fill" style={`width:${Math.max(6, axis.value * 100)}%`}></div>
							</div>
							<div class="axis-value">{Math.round(axis.value * 100)}</div>
						</div>
					{/each}
				</div>
			</section>
		{/each}
	</div>

	<div class="topic-tensor">
		<div class="tensor-head">
			<div>Topic Tensor</div>
			<div>{semantic.regionalBiasApplied ? 'regional bias applied' : 'regional bias off'}</div>
		</div>

		{#each semantic.topicClusters as topic}
			{@const left = topicFor(semantic.traditionProfiles.a, topic.id)}
			{@const right = topicFor(semantic.traditionProfiles.b, topic.id)}
			<button
				class="topic-row"
				class:active={activeTopicId === topic.id}
				onclick={() => onSelectTopic(topic.id)}
			>
				<div class="topic-summary">
					<div class="topic-title">{topic.title}</div>
					<div class="topic-detail">
						<span>{topic.cluster}</span>
						<span>{relationLabel(topic.relation)}</span>
						<span>{topic.splitEchoCount} split echoes</span>
						{#if topic.regionalSignalCount}
							<span>{topic.regionalSignalCount} regional signals</span>
						{/if}
					</div>
				</div>

				<div class="tensor-panels">
					{#each [left, right] as topicTensor, index}
						<div class="tensor-panel" style={`--panel-color:${index === 0 ? semantic.traditionProfiles.a.color : semantic.traditionProfiles.b.color}`}>
							<div class="tensor-panel-head">
								<span>{index === 0 ? semantic.traditionProfiles.a.shortName : semantic.traditionProfiles.b.shortName}</span>
								<span>{topicTensor?.status ?? 'missing'}</span>
							</div>
							<div class="tensor-family-line">
								{topicTensor?.familyLabels.join(' · ') || 'No compiled family assignment yet'}
							</div>
							<div class="subvector-grid">
								{#each topicTensor?.subVectors ?? [] as vector}
									<div class="subvector-cell">
										<div class="subvector-label">{vector.label}</div>
										<div class="subvector-track">
											<div class="subvector-fill" style={`width:${Math.max(6, vector.value * 100)}%`}></div>
										</div>
										<div class="subvector-value">{Math.round(vector.value * 100)}</div>
									</div>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			</button>
		{/each}
	</div>
</div>

<style>
	.tensor-view {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.profile-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.9rem;
	}

	.profile-card,
	.topic-tensor {
		border: 1px solid var(--color-border);
		border-radius: 16px;
		background:
			linear-gradient(180deg, color-mix(in srgb, var(--color-bg-card) 94%, transparent), transparent),
			var(--color-bg-secondary);
	}

	.profile-card {
		padding: 1rem;
	}

	.profile-head,
	.axis-row,
	.tensor-head,
	.tensor-panel-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.8rem;
	}

	.profile-kicker,
	.origin-pill,
	.axis-label,
	.axis-value,
	.tensor-head,
	.topic-detail,
	.tensor-panel-head,
	.subvector-label,
	.subvector-value,
	.tag {
		font-family: var(--font-ui);
	}

	.profile-kicker,
	.tensor-head {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.07em;
		color: var(--color-accent);
	}

	.profile-head h4 {
		font-size: 1rem;
	}

	.origin-pill,
	.tag {
		padding: 0.22rem 0.5rem;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--profile-color) 42%, transparent);
		background: color-mix(in srgb, var(--profile-color) 12%, transparent);
		color: color-mix(in srgb, var(--profile-color) 80%, white);
		font-size: 0.67rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.profile-note,
	.profile-meta {
		font-size: 0.88rem;
		line-height: 1.6;
		color: var(--color-text-secondary);
	}

	.profile-note {
		margin: 0.7rem 0 0.55rem;
	}

	.profile-meta {
		margin-top: 0.18rem;
	}

	.tag-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-top: 0.7rem;
	}

	.axis-list {
		display: flex;
		flex-direction: column;
		gap: 0.7rem;
		margin-top: 0.95rem;
	}

	.axis-row {
		align-items: center;
	}

	.axis-copy {
		min-width: 0;
		flex: 1;
	}

	.axis-label {
		display: block;
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
		margin-bottom: 0.16rem;
	}

	.axis-detail {
		display: block;
		font-size: 0.8rem;
		line-height: 1.5;
		color: var(--color-text-secondary);
	}

	.axis-meter {
		position: relative;
		width: 168px;
		height: 10px;
		flex-shrink: 0;
	}

	.axis-track,
	.axis-fill,
	.subvector-track,
	.subvector-fill {
		border-radius: 999px;
	}

	.axis-track {
		width: 100%;
		height: 100%;
		background: color-mix(in srgb, var(--color-border) 72%, transparent);
	}

	.axis-fill {
		position: absolute;
		left: 0;
		top: 0;
		height: 100%;
		background: var(--profile-color);
	}

	.axis-value,
	.subvector-value {
		font-size: 0.72rem;
		color: var(--color-text-muted);
		width: 2.4rem;
		text-align: right;
	}

	.topic-tensor {
		overflow: hidden;
	}

	.tensor-head {
		padding: 0.75rem 0.95rem;
		border-bottom: 1px solid var(--color-border);
		background: color-mix(in srgb, var(--color-bg-tertiary) 88%, transparent);
	}

	.topic-row {
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		width: 100%;
		padding: 0.95rem;
		text-align: left;
		border-bottom: 1px solid color-mix(in srgb, var(--color-border) 72%, transparent);
	}

	.topic-row:last-child {
		border-bottom: none;
	}

	.topic-row:hover,
	.topic-row.active {
		background: color-mix(in srgb, var(--color-accent) 7%, var(--color-bg-card));
	}

	.topic-title {
		font-size: 0.96rem;
		font-weight: 600;
		color: var(--color-text);
	}

	.topic-detail,
	.tensor-panel-head,
	.tensor-family-line,
	.subvector-label,
	.subvector-value {
		font-size: 0.68rem;
		color: var(--color-text-muted);
	}

	.topic-detail {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-top: 0.28rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.tensor-panels {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.8rem;
	}

	.tensor-panel {
		border: 1px solid color-mix(in srgb, var(--panel-color) 22%, var(--color-border));
		border-radius: 14px;
		padding: 0.8rem;
		background: color-mix(in srgb, var(--panel-color) 6%, transparent);
	}

	.tensor-panel-head {
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.tensor-family-line {
		margin: 0.35rem 0 0.75rem;
		line-height: 1.55;
	}

	.subvector-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.45rem 0.7rem;
	}

	.subvector-cell {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 0.35rem;
		align-items: center;
	}

	.subvector-track {
		height: 7px;
		background: color-mix(in srgb, var(--color-border) 72%, transparent);
		position: relative;
	}

	.subvector-fill {
		position: absolute;
		left: 0;
		top: 0;
		height: 100%;
		background: var(--panel-color);
	}

	@media (max-width: 980px) {
		.profile-grid,
		.tensor-panels {
			grid-template-columns: 1fr;
		}

		.axis-row {
			flex-direction: column;
			align-items: stretch;
		}

		.axis-meter {
			width: 100%;
		}
	}
</style>
