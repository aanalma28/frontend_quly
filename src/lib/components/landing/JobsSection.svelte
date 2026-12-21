<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowRight, Briefcase, Lock, MapPin, Search } from '@lucide/svelte';
	import { reveal } from './reveal.js';
	import {
		listPublicJobsApi,
		type JobWorkplaceType,
		type PublicJobItem
	} from '#lib/services/jobApi.js';

	const workplaceLabel: Record<string, string> = { REMOTE: 'Remote', WFO: 'WFO', HYBRID: 'Hybrid' };
	const employmentLabel: Record<string, string> = {
		FULL_TIME: 'Full Time',
		PART_TIME: 'Part Time',
		CONTRACT: 'Kontrak',
		FREELANCE: 'Freelance',
		INTERNSHIP: 'Magang'
	};
	const filters: Array<{ value: JobWorkplaceType | ''; label: string }> = [
		{ value: '', label: 'Semua' },
		{ value: 'REMOTE', label: 'Remote' },
		{ value: 'HYBRID', label: 'Hybrid' },
		{ value: 'WFO', label: 'WFO' }
	];
	const pageSize = 9;

	let jobs = $state<PublicJobItem[]>([]);
	let total = $state(0);
	let page = $state(1);
	let totalPages = $state(1);
	let loading = $state(true);
	let loadingMore = $state(false);
	let error = $state<string | null>(null);
	let search = $state('');
	let workplaceType = $state<JobWorkplaceType | ''>('');
	let searchTimer: ReturnType<typeof setTimeout> | undefined;
	let requestId = 0;

	async function load(reset = true) {
		const id = ++requestId;
		if (reset) {
			loading = true;
			page = 1;
		} else {
			loadingMore = true;
		}
		error = null;
		try {
			const result = await listPublicJobsApi({
				page: reset ? 1 : page + 1,
				limit: pageSize,
				search,
				workplaceType
			});
			if (id !== requestId) return;
			jobs = reset ? result.items : [...jobs, ...result.items];
			page = result.meta.page;
			total = result.meta.total;
			totalPages = result.meta.totalPages;
		} catch (err) {
			if (id !== requestId) return;
			error = err instanceof Error ? err.message : 'Lowongan belum dapat dimuat.';
		} finally {
			if (id === requestId) {
				loading = false;
				loadingMore = false;
			}
		}
	}

	function onSearchInput() {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(() => void load(), 350);
	}

	function setFilter(value: JobWorkplaceType | '') {
		if (workplaceType === value) return;
		workplaceType = value;
		void load();
	}

	function salaryLabel(job: PublicJobItem): string | null {
		if (job.isSalaryConfidential || (!job.salaryMin && !job.salaryMax)) return null;
		const format = (value: number) =>
			new Intl.NumberFormat('id-ID', {
				style: 'currency',
				currency: job.salaryCurrency || 'IDR',
				notation: 'compact',
				maximumFractionDigits: 1
			}).format(value);
		if (job.salaryMin && job.salaryMax && job.salaryMin !== job.salaryMax) {
			return `${format(job.salaryMin)} – ${format(job.salaryMax)}`;
		}
		return format((job.salaryMin ?? job.salaryMax) as number);
	}

	function postedLabel(value: string): string {
		const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
		if (Number.isNaN(days)) return '';
		if (days <= 0) return 'Hari ini';
		if (days === 1) return 'Kemarin';
		if (days < 30) return `${days} hari lalu`;
		return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(value));
	}

	onMount(() => {
		void load();
		return () => clearTimeout(searchTimer);
	});
</script>

<section class="jobs-section section-shell" id="lowongan" aria-labelledby="jobs-title">
	<div class="section-heading reveal" use:reveal>
		<span class="eyebrow">Lowongan terbaru</span>
		<h2 id="jobs-title">
			Lowongan yang sedang dibuka.<br /><span>Lihat dulu, lamar setelah daftar.</span>
		</h2>
		<p>
			Daftar ini diperbarui terus dari berbagai sumber. Buat akun gratis untuk melihat cara melamar,
			mengecek kecocokan dengan CV-mu, dan mengirim lamaran otomatis.
		</p>
	</div>

	<div class="jobs-toolbar">
		<label class="jobs-search">
			<Search size={16} />
			<input
				type="search"
				placeholder="Cari posisi, perusahaan, atau kota"
				bind:value={search}
				oninput={onSearchInput}
				maxlength="100"
				aria-label="Cari lowongan"
			/>
		</label>
		<div class="jobs-filters" role="group" aria-label="Filter tipe kerja">
			{#each filters as filter}
				<button
					type="button"
					class:active={workplaceType === filter.value}
					aria-pressed={workplaceType === filter.value}
					onclick={() => setFilter(filter.value)}
				>
					{filter.label}
				</button>
			{/each}
		</div>
	</div>

	{#if loading}
		<div class="jobs-grid" aria-busy="true">
			{#each Array(6) as _, index (index)}
				<div class="job-card skeleton"></div>
			{/each}
		</div>
	{:else if error}
		<div class="jobs-empty">
			<p>{error}</p>
			<button type="button" class="jobs-more" onclick={() => load()}>Coba lagi</button>
		</div>
	{:else if jobs.length === 0}
		<div class="jobs-empty">
			<p>Belum ada lowongan yang cocok dengan pencarianmu.</p>
		</div>
	{:else}
		<p class="jobs-count">{total.toLocaleString('id-ID')} lowongan aktif</p>
		<div class="jobs-grid">
			{#each jobs as job (job.id)}
				<article class="job-card">
					<div class="job-head">
						<div class="job-icon"><Briefcase size={18} strokeWidth={1.8} /></div>
						<span class="job-date">{postedLabel(job.scrapedAt)}</span>
					</div>
					<h3>{job.jobTitle}</h3>
					<p class="job-company">{job.companyName}</p>
					<div class="job-tags">
						<span><MapPin size={12} /> {job.location}</span>
						{#if workplaceLabel[job.workplaceType]}<span>{workplaceLabel[job.workplaceType]}</span>{/if}
						{#if employmentLabel[job.employmentType]}<span>{employmentLabel[job.employmentType]}</span>{/if}
						{#if salaryLabel(job)}<span class="salary">{salaryLabel(job)}</span>{/if}
					</div>
					<p class="job-summary">{job.jobDescriptionSummary}</p>
					<a href="/auth/register" class="job-cta">
						<Lock size={13} /> Daftar untuk lihat cara melamar <ArrowRight size={14} />
					</a>
				</article>
			{/each}
		</div>
		{#if page < totalPages}
			<div class="jobs-footer">
				<button type="button" class="jobs-more" disabled={loadingMore} onclick={() => load(false)}>
					{loadingMore ? 'Memuat…' : 'Tampilkan lebih banyak'}
				</button>
			</div>
		{/if}
	{/if}
</section>

<style>
	.jobs-section {
		padding-bottom: 96px;
	}

	.jobs-toolbar {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 18px;
	}

	.jobs-search {
		display: flex;
		flex: 1 1 320px;
		max-width: 460px;
		align-items: center;
		gap: 8px;
		padding: 0 14px;
		border: 1px solid #e4e3ec;
		border-radius: 12px;
		background: white;
		color: #8a8aa0;
	}

	.jobs-search input {
		width: 100%;
		height: 42px;
		border: 0;
		outline: none;
		background: transparent;
		color: var(--ink);
		font: inherit;
		font-size: 14px;
	}

	.jobs-filters {
		display: flex;
		gap: 6px;
	}

	.jobs-filters button {
		height: 36px;
		padding: 0 14px;
		border: 1px solid #e4e3ec;
		border-radius: 999px;
		background: white;
		color: #55566e;
		font: inherit;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.jobs-filters button.active {
		border-color: var(--purple);
		background: var(--purple);
		color: white;
	}

	.jobs-count {
		margin: 0 0 12px;
		color: var(--muted);
		font-size: 13px;
	}

	.jobs-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 16px;
	}

	.job-card {
		display: flex;
		flex-direction: column;
		min-height: 250px;
		padding: 20px;
		border: 1px solid #eeedf2;
		border-radius: 16px;
		background: white;
		box-shadow: 0 7px 23px rgb(44 39 81 / 3%);
	}

	.job-card.skeleton {
		background: linear-gradient(90deg, #f4f3f8 25%, #fbfafd 50%, #f4f3f8 75%);
		background-size: 200% 100%;
		animation: shimmer 1.4s infinite;
	}

	.job-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.job-icon {
		display: grid;
		width: 36px;
		height: 36px;
		place-items: center;
		border-radius: 10px;
		background: #eaf0fb;
		color: var(--purple);
	}

	.job-date {
		color: #9a9aae;
		font-size: 12px;
	}

	.job-card h3 {
		margin: 14px 0 2px;
		color: #292941;
		font-size: 16px;
		font-weight: 700;
		line-height: 1.3;
	}

	.job-company {
		margin: 0 0 10px;
		color: #5f6078;
		font-size: 13px;
		font-weight: 600;
	}

	.job-tags {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 10px;
	}

	.job-tags span {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 3px 8px;
		border-radius: 999px;
		background: #f4f3f8;
		color: #5a5b72;
		font-size: 11.5px;
		font-weight: 600;
	}

	.job-tags span.salary {
		background: #e9f8ef;
		color: #1f7a45;
	}

	.job-summary {
		display: -webkit-box;
		flex: 1;
		margin: 0 0 14px;
		overflow: hidden;
		color: var(--muted);
		font-size: 13px;
		line-height: 1.55;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 3;
		line-clamp: 3;
	}

	.job-cta {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--purple);
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
	}

	.job-cta:hover {
		color: var(--purple-dark);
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
		margin-top: 22px;
	}

	.jobs-more {
		height: 40px;
		padding: 0 18px;
		border: 1px solid #dcdbe6;
		border-radius: 10px;
		background: white;
		color: var(--ink);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
	}

	.jobs-more:disabled {
		opacity: 0.6;
		cursor: default;
	}

	@keyframes shimmer {
		to {
			background-position: -200% 0;
		}
	}

	@media (max-width: 900px) {
		.jobs-grid {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 680px) {
		.jobs-section {
			padding-bottom: 64px;
		}

		.jobs-grid {
			grid-template-columns: 1fr;
			gap: 12px;
		}

		.jobs-search {
			max-width: none;
		}

		.jobs-filters {
			overflow-x: auto;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.job-card.skeleton {
			animation: none;
		}
	}
</style>
