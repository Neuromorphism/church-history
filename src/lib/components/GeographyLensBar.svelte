<script lang="ts">
	import { selectedGeographyLens } from '$lib/stores';
	import { GEOGRAPHY_LENS_INFO } from '$lib/types';
	import type { GeographyLensId } from '$lib/types';

	const chipLenses = Object.entries(GEOGRAPHY_LENS_INFO) as Array<
		[GeographyLensId, (typeof GEOGRAPHY_LENS_INFO)[GeographyLensId]]
	>;
	const mapLenses = chipLenses.filter(([id]) => id !== 'all');

	let isOpen = $state(false);

	function chooseLens(id: GeographyLensId) {
		$selectedGeographyLens = id;
	}
</script>

<div class="geography-shell">
	<div class="geography-bar">
		<div class="geography-copy">
			<div class="geography-kicker">Regional Bias</div>
			<div class="geography-title">
				{GEOGRAPHY_LENS_INFO[$selectedGeographyLens].label}
			</div>
			<p>{GEOGRAPHY_LENS_INFO[$selectedGeographyLens].note}</p>
		</div>

		<div class="geography-actions">
			<div class="active-chip" style="--lens-color: {GEOGRAPHY_LENS_INFO[$selectedGeographyLens].accent}">
				{GEOGRAPHY_LENS_INFO[$selectedGeographyLens].shortLabel}
			</div>
			<button class="toggle-btn" onclick={() => (isOpen = !isOpen)}>
				{isOpen ? 'Collapse Map' : 'Choose Region'}
			</button>
		</div>
	</div>

	{#if isOpen}
		<div class="drawer">
			<div class="drawer-head">
				<div>
					<div class="drawer-title">Map Bias</div>
					<p>
						Pick a region to weight most strongly, or choose
						<strong>All</strong>
						to remove regional bias while keeping geography available as a clustering signal.
					</p>
				</div>
				<button class="collapse-btn" onclick={() => (isOpen = false)}>Hide</button>
			</div>

			<div class="drawer-body">
				<div class="map-shell">
					<svg viewBox="0 0 320 144" class="world-map" aria-label="Select geography bias">
						<defs>
							<pattern id="geo-grid" width="32" height="24" patternUnits="userSpaceOnUse">
								<path d="M 32 0 L 0 0 0 24" fill="none" class="grid-line" />
							</pattern>
						</defs>

						<rect x="0" y="0" width="320" height="144" class="ocean" />
						<rect x="0" y="0" width="320" height="144" fill="url(#geo-grid)" opacity="0.5" />

						<path
							class="continent"
							d="M34 24 C22 28, 14 39, 18 51 C24 62, 37 60, 45 68 C53 76, 61 91, 74 98 C82 101, 90 93, 88 82 C85 70, 71 61, 66 48 C61 36, 51 27, 34 24 Z"
						/>
						<path
							class="continent"
							d="M94 19 C102 15, 111 17, 117 23 C122 28, 129 28, 137 29 C145 30, 151 35, 151 41 C148 48, 137 51, 133 57 C129 64, 124 67, 119 67 C112 66, 105 60, 100 52 C95 44, 89 36, 90 28 C90 24, 92 21, 94 19 Z"
						/>
						<path
							class="continent"
							d="M124 57 C133 60, 142 68, 149 79 C156 92, 160 110, 153 122 C146 129, 134 122, 131 111 C128 101, 122 95, 118 86 C115 77, 116 63, 124 57 Z"
						/>
						<path
							class="continent"
							d="M158 29 C170 22, 186 22, 199 28 C208 32, 218 32, 232 30 C246 29, 262 35, 277 44 C287 51, 301 61, 302 70 C296 76, 282 76, 271 74 C259 72, 250 74, 242 81 C235 89, 226 90, 215 87 C205 84, 196 86, 188 91 C180 95, 171 94, 165 88 C161 79, 165 69, 170 61 C176 51, 165 44, 158 29 Z"
						/>
						<path
							class="continent"
							d="M246 102 C255 102, 264 108, 270 116 C275 123, 273 131, 266 134 C258 136, 249 133, 244 125 C240 118, 240 108, 246 102 Z"
						/>

						{#each mapLenses as [id, lens]}
							<g>
								<circle
									cx={lens.mapX * 3.2}
									cy={lens.mapY * 1.44}
									r={$selectedGeographyLens === id ? 7.5 : 5}
									class="hotspot-ring"
									style="--lens-color: {lens.accent}"
								/>
								<circle
									cx={lens.mapX * 3.2}
									cy={lens.mapY * 1.44}
									r="3.2"
									class="hotspot-core"
									style="--lens-color: {lens.accent}"
								/>
								<circle
									cx={lens.mapX * 3.2}
									cy={lens.mapY * 1.44}
									r="11"
									fill="transparent"
									role="button"
									tabindex="0"
									aria-label={`Select ${lens.label}`}
									onclick={() => chooseLens(id)}
									onkeydown={(event) => event.key === 'Enter' && chooseLens(id)}
								/>
							</g>
						{/each}
					</svg>
				</div>

				<div class="chip-panel">
					<div class="chip-panel-title">Bias Options</div>
					<div class="lens-chips">
						{#each chipLenses as [id, lens]}
							<button
								class="lens-chip"
								class:active={$selectedGeographyLens === id}
								style="--lens-color: {lens.accent}"
								onclick={() => chooseLens(id)}
							>
								{lens.shortLabel}
							</button>
						{/each}
					</div>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.geography-shell {
		border-bottom: 1px solid var(--color-border);
		background:
			radial-gradient(circle at 12% 20%, color-mix(in srgb, var(--color-accent) 8%, transparent), transparent 28%),
			var(--color-bg-secondary);
		flex-shrink: 0;
	}

	.geography-bar,
	.drawer {
		padding: 0.7rem 1.5rem;
	}

	.geography-bar,
	.geography-actions,
	.drawer-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.geography-copy {
		max-width: 42rem;
	}

	.geography-kicker,
	.geography-copy p,
	.active-chip,
	.toggle-btn,
	.drawer-title,
	.chip-panel-title,
	.lens-chip,
	.collapse-btn {
		font-family: var(--font-ui);
	}

	.geography-kicker,
	.drawer-title,
	.chip-panel-title {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--color-accent);
		margin-bottom: 0.18rem;
	}

	.geography-title {
		font-size: 0.92rem;
		font-weight: 600;
		color: var(--color-text);
		margin-bottom: 0.28rem;
	}

	.geography-copy p,
	.drawer-head p {
		font-size: 0.77rem;
		line-height: 1.55;
		color: var(--color-text-secondary);
	}

	.geography-actions {
		flex-shrink: 0;
	}

	.active-chip,
	.lens-chip {
		padding: 0.24rem 0.56rem;
		border-radius: 999px;
		border: 1px solid color-mix(in srgb, var(--lens-color) 36%, var(--color-border));
		background: color-mix(in srgb, var(--lens-color) 12%, transparent);
		color: color-mix(in srgb, var(--lens-color) 78%, white);
		font-size: 0.68rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.toggle-btn,
	.collapse-btn {
		font-size: 0.73rem;
		padding: 0.38rem 0.7rem;
		border-radius: 999px;
		border: 1px solid var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
	}

	.drawer {
		border-top: 1px solid color-mix(in srgb, var(--color-border) 70%, transparent);
		background: color-mix(in srgb, var(--color-bg-card) 82%, transparent);
	}

	.drawer-body {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		margin-top: 0.8rem;
	}

	.map-shell {
		flex-shrink: 0;
	}

	.world-map {
		width: 320px;
		height: 144px;
		border-radius: 14px;
		border: 1px solid color-mix(in srgb, var(--color-border) 85%, transparent);
		background: linear-gradient(180deg, rgba(7, 20, 35, 0.9), rgba(10, 30, 48, 0.96));
	}

	.ocean {
		fill: rgba(7, 20, 35, 0.95);
	}

	.grid-line {
		stroke: rgba(148, 163, 184, 0.13);
		stroke-width: 1;
	}

	.continent {
		fill: rgba(177, 162, 124, 0.18);
		stroke: rgba(226, 232, 240, 0.1);
		stroke-width: 1;
	}

	.hotspot-ring {
		fill: color-mix(in srgb, var(--lens-color) 18%, transparent);
		stroke: color-mix(in srgb, var(--lens-color) 70%, white);
		stroke-width: 1.2;
	}

	.hotspot-core {
		fill: var(--lens-color);
	}

	.chip-panel {
		flex: 1;
	}

	.lens-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.lens-chip {
		border-color: var(--color-border);
		background: var(--color-bg-tertiary);
		color: var(--color-text-secondary);
	}

	.lens-chip.active {
		border-color: color-mix(in srgb, var(--lens-color) 50%, transparent);
		background: color-mix(in srgb, var(--lens-color) 14%, transparent);
		color: color-mix(in srgb, var(--lens-color) 78%, white);
	}

	@media (max-width: 1100px) {
		.geography-bar,
		.drawer-head,
		.drawer-body {
			flex-direction: column;
			align-items: stretch;
		}

		.geography-actions {
			justify-content: flex-start;
		}

		.world-map {
			width: 100%;
			max-width: 420px;
			align-self: center;
		}
	}
</style>
