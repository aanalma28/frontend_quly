<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ArrowRight, Search } from '@lucide/svelte';
	import { reveal } from './reveal.js';
	import PublicJobCard from '#lib/components/jobs/PublicJobCard.svelte';
	import { listPublicJobsApi, type PublicJobItem } from '#lib/services/jobApi.js';
	import { emptyJobFilters, jobFiltersHref } from '#lib/utils/jobFilters.js';

	// The landing page only teases the newest jobs; browsing happens on /lowongan.
	let jobs = $state<PublicJobItem[]>([]);
	let total = $state(0);
	let loading = $state(true);
	let failed = $state(false);
	let search = $state('');

	async function load() {
		loading = true;
		failed = false;
		try {
			const result = await listPublicJobsApi({ limit: 6 });
			jobs = result.items;
			total = result.meta.total;
		} catch {
			failed = true;
		} finally {
			loading = false;
		}
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		void goto(jobFiltersHref({ ...emptyJobFilters, q: search }));
	}

	onMount(() => {
		void load();
	});
</script>

<section class="jobs-section section-shell" id="lowongan" aria-labelledby="jobs-title">
	<div class="section-heading reveal" use:reveal>
		<span class="eyebrow">Lowongan terbaru</span>
		<h2 id="jobs-title">
			Lowongan yang sedang dibuka.<br /><span>Cari, cek sumber aslinya, lalu lamar.</span>
		</h2>
		<p>
			Dikumpulkan dari berbagai sumber dan diperbarui terus. Lihat detail dan poster aslinya tanpa
			perlu login.
		</p>
	</div>

	<form class="jobs-search" onsubmit={submit} role="search">
		<Search size={17} />
		<input
			type="search"
			bind:value={search}
			maxlength="100"
			placeholder="Cari posisi atau perusahaan"
			aria-label="Cari lowongan"
		/>
		<button type="submit">Cari</button>
	</form>

	{#if loading}
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3" aria-busy="true">
			{#each Array(6) as _, index (index)}
				<div class="skeleton"></div>
			{/each}
		</div>
	{:else if failed}
		<div class="jobs-empty">
			<p>Lowongan belum dapat dimuat.</p>
			<button type="button" class="jobs-more" onclick={() => load()}>Coba lagi</button>
		</div>
	{:else if jobs.length === 0}
		<div class="jobs-empty"><p>Belum ada lowongan aktif saat ini.</p></div>
	{:else}
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
			{#each jobs as job (job.id)}
				<PublicJobCard {job} />
			{/each}
		</div>
		<div class="jobs-footer">
			<a href="/lowongan" class="jobs-more">
				Lihat semua {total.toLocaleString('id-ID')} lowongan <ArrowRight size={15} />
			</a>
		</div>
	{/if}
</section>

<style>
	.jobs-section {
		padding-bottom: 96px;
	}

	.jobs-search {
		display: flex;
		max-width: 560px;
		height: 50px;
		align-items: center;
		gap: 8px;
		margin: 0 auto 24px;
		padding: 0 6px 0 16px;
		border: 1px solid #e4e3ec;
		border-radius: 14px;
		background: white;
		box-shadow: 0 6px 20px rgb(44 39 81 / 5%);
		color: #8a8aa0;
	}

	.jobs-search:focus-within {
		border-color: #9fb8ea;
	}

	.jobs-search input {
		width: 100%;
		min-width: 0;
		height: 100%;
		border: 0;
		outline: none;
		background: transparent;
		color: var(--ink);
		font: inherit;
		font-size: 14px;
	}

	.jobs-search button {
		height: 38px;
		padding: 0 18px;
		border: 0;
		border-radius: 10px;
		background: var(--purple);
		color: white;
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		cursor: pointer;
	}

	.skeleton {
		min-height: 220px;
		border-radius: 16px;
		background: linear-gradient(90deg, #f4f3f8 25%, #fbfafd 50%, #f4f3f8 75%);
		background-size: 200% 100%;
		animation: shimmer 1.4s infinite;
	}

	.jobs-empty {
		padding: 40px 20px;
		border: 1px dashed #dcdbe6;
		border-radius: 16px;
		color: var(--muted);
		text-align: center;
	}

	.jobs-footer {
		display: flex;
		justify-content: center;
		margin-top: 24px;
	}

	.jobs-more {
		display: inline-flex;
		height: 44px;
		align-items: center;
		gap: 6px;
		padding: 0 20px;
		border: 1px solid #dcdbe6;
		border-radius: 12px;
		background: white;
		color: var(--ink);
		font: inherit;
		font-size: 14px;
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
	}

	.jobs-more:hover {
		border-color: #b9cbef;
	}

	@keyframes shimmer {
		to {
			background-position: -200% 0;
		}
	}

	@media (max-width: 680px) {
		.jobs-section {
			padding-bottom: 64px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.skeleton {
			animation: none;
		}
	}
</style>
