<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { navigating } from '$app/state';
	import {
		ChevronLeft,
		ChevronRight,
		MapPin,
		RotateCcw,
		Search,
		SlidersHorizontal,
		X
	} from '@lucide/svelte';
	import Navbar from '#lib/components/landing/Navbar.svelte';
	import Footer from '#lib/components/landing/Footer.svelte';
	import PublicJobCard from '#lib/components/jobs/PublicJobCard.svelte';
	import {
		activeFilterCount,
		emptyJobFilters,
		jobFiltersHref,
		paginationItems,
		postedWithinOptions,
		PUBLIC_JOBS_PAGE_SIZE,
		type PublicJobFilters
	} from '#lib/utils/jobFilters.js';
	import { employmentLabels, workplaceLabels } from '#lib/utils/jobFormat.js';
	import '#lib/components/landing/landing.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const filters = $derived(data.filters);
	const result = $derived(data.result);
	const jobs = $derived(result?.items ?? []);
	const total = $derived(result?.meta.total ?? 0);
	const totalPages = $derived(result?.meta.totalPages ?? 1);
	const loading = $derived(navigating.to?.url.pathname === '/lowongan');
	const extraFilters = $derived(activeFilterCount(filters));
	const hasAnyFilter = $derived(extraFilters > 0 || Boolean(filters.q.trim()));
	const firstIndex = $derived((filters.hal - 1) * PUBLIC_JOBS_PAGE_SIZE + 1);
	const lastIndex = $derived(Math.min(filters.hal * PUBLIC_JOBS_PAGE_SIZE, total));

	// Text inputs are local so typing is not interrupted; they follow the URL
	// (back/forward, reset) unless the visitor is typing in them right now.
	let searchText = $state('');
	let locationText = $state('');
	let searchForm = $state<HTMLFormElement | null>(null);
	let filtersOpen = $state(false);
	let listTop = $state<HTMLElement | null>(null);
	let typingTimer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		const q = filters.q;
		const lokasi = filters.lokasi;
		const active = typeof document === 'undefined' ? null : document.activeElement;
		const typing = active instanceof HTMLInputElement && Boolean(searchForm?.contains(active));
		if (typing) return;
		searchText = q;
		locationText = lokasi;
	});

	async function apply(
		patch: Partial<PublicJobFilters>,
		options: { replace?: boolean; scroll?: boolean } = {}
	) {
		clearTimeout(typingTimer);
		const next = { ...filters, q: searchText, lokasi: locationText, hal: 1, ...patch };
		const href = jobFiltersHref(next);
		if (href === jobFiltersHref(filters)) return;
		await goto(href, { reset: false, replace: options.replace });
		if (options.scroll) {
			await tick();
			listTop?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
	}

	function onTyping() {
		clearTimeout(typingTimer);
		typingTimer = setTimeout(() => void apply({}, { replace: true }), 450);
	}

	function submitSearch(event: SubmitEvent) {
		event.preventDefault();
		filtersOpen = false;
		void apply({});
	}

	function resetFilters() {
		searchText = '';
		locationText = '';
		void apply({ ...emptyJobFilters });
	}

	function goPage(page: number) {
		if (page < 1 || page > totalPages || page === filters.hal) return;
		void apply({ hal: page }, { scroll: true });
	}

	const itemListData = $derived({
		'@context': 'https://schema.org',
		'@type': 'ItemList',
		itemListElement: jobs.map((job, index) => ({
			'@type': 'ListItem',
			position: firstIndex + index,
			url: `https://quly.web.id/lowongan/${job.id}`,
			name: `${job.jobTitle} — ${job.companyName}`
		}))
	});

	const pageTitle = $derived(
		filters.q.trim()
			? `Lowongan "${filters.q.trim()}" — Quly`
			: filters.lokasi.trim()
				? `Lowongan kerja di ${filters.lokasi.trim()} — Quly`
				: 'Lowongan Kerja Terbaru di Indonesia — Quly'
	);

	onMount(() => {
		document.documentElement.classList.add('landing-page');
		return () => {
			clearTimeout(typingTimer);
			document.documentElement.classList.remove('landing-page');
		};
	});
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta
		name="description"
		content="Cari lowongan kerja terbaru dari berbagai sumber: filter berdasarkan lokasi, tipe kerja, dan jenis pekerjaan, lalu lihat detail beserta poster aslinya."
	/>
	{#if hasAnyFilter || filters.hal > 1}
		<meta name="robots" content="noindex, follow" />
	{/if}
	<link rel="canonical" href="https://quly.web.id/lowongan" />
	{@html `<script type="application/ld+json">${JSON.stringify(itemListData).replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<!-- overflow-x: clip (not hidden) keeps the sticky filter bar working. -->
<div class="landing" style="overflow: visible; overflow-x: clip">
	<Navbar />

	<main class="mx-auto w-[min(1120px,calc(100%-32px))] pb-20 pt-8 sm:w-[min(1120px,calc(100%-64px))] sm:pt-12">
		<header class="max-w-2xl">
			<p class="text-[11px] font-bold uppercase tracking-[1.1px] text-slate-500">Lowongan kerja</p>
			<h1 class="mt-2 text-[28px] font-extrabold leading-tight tracking-tight text-[var(--ink)] sm:text-4xl">
				Temukan lowongan yang pas buatmu
			</h1>
			<p class="mt-2 text-sm leading-relaxed text-slate-500">
				Dikumpulkan dari berbagai sumber dan diperbarui terus. Buka detailnya untuk melihat syarat,
				cara melamar, dan poster aslinya.
			</p>
		</header>

		<form
			class="sticky top-0 z-20 -mx-4 mt-6 border-b border-slate-200/70 bg-[#fcfbf8]/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:bg-white sm:p-3 sm:shadow-[0_6px_20px_rgb(44_39_81/5%)]"
			bind:this={searchForm}
			onsubmit={submitSearch}
			role="search"
		>
			<div class="flex gap-2">
				<label class="flex h-11 min-w-0 flex-[2] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
					<Search size={17} class="shrink-0 text-slate-400" />
					<input
						bind:value={searchText}
						oninput={onTyping}
						type="search"
						maxlength="100"
						placeholder="Posisi atau perusahaan"
						aria-label="Cari posisi atau perusahaan"
						class="h-full w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
					/>
				</label>
				<label class="hidden h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 md:flex">
					<MapPin size={16} class="shrink-0 text-slate-400" />
					<input
						bind:value={locationText}
						oninput={onTyping}
						type="text"
						maxlength="80"
						placeholder="Kota / lokasi"
						aria-label="Lokasi"
						class="h-full w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
					/>
				</label>
				<button
					type="button"
					class="relative inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 md:hidden"
					aria-expanded={filtersOpen}
					aria-controls="job-filters"
					onclick={() => (filtersOpen = !filtersOpen)}
				>
					<SlidersHorizontal size={16} /> Filter
					{#if extraFilters > 0}
						<span class="grid size-5 place-items-center rounded-full bg-blue-700 text-[10px] text-white">{extraFilters}</span>
					{/if}
				</button>
				<button type="submit" class="hidden h-11 shrink-0 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white transition hover:bg-blue-800 md:block">
					Cari
				</button>
			</div>

			<div id="job-filters" class="mt-2 gap-2 md:mt-3 md:flex md:flex-wrap md:items-center" class:hidden={!filtersOpen} class:grid={filtersOpen}>
				<label class="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 md:hidden">
					<MapPin size={15} class="shrink-0 text-slate-400" />
					<input
						bind:value={locationText}
						oninput={onTyping}
						type="text"
						maxlength="80"
						placeholder="Kota / lokasi"
						aria-label="Lokasi"
						class="h-full w-full min-w-0 bg-transparent text-sm outline-none"
					/>
				</label>

				<div class="flex flex-wrap gap-1.5" role="group" aria-label="Tipe kerja">
					{#each [{ value: '', label: 'Semua' }, ...Object.entries(workplaceLabels).map(([value, label]) => ({ value, label }))] as option (option.value)}
						<button
							type="button"
							class="h-9 rounded-full border px-3 text-[13px] font-semibold transition {filters.tipe === option.value
								? 'border-blue-700 bg-blue-700 text-white'
								: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}"
							aria-pressed={filters.tipe === option.value}
							onclick={() => apply({ tipe: option.value as PublicJobFilters['tipe'] })}
						>
							{option.label}
						</button>
					{/each}
				</div>

				<select
					class="h-9 rounded-full border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-600 md:ml-auto"
					aria-label="Jenis pekerjaan"
					value={filters.jenis}
					onchange={(event) => apply({ jenis: event.currentTarget.value as PublicJobFilters['jenis'] })}
				>
					<option value="">Semua jenis</option>
					{#each Object.entries(employmentLabels) as [value, label] (value)}
						<option {value}>{label}</option>
					{/each}
				</select>

				<select
					class="h-9 rounded-full border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-600"
					aria-label="Waktu posting"
					value={String(filters.waktu)}
					onchange={(event) => apply({ waktu: event.currentTarget.value ? Number(event.currentTarget.value) : '' })}
				>
					<option value="">Kapan saja</option>
					{#each postedWithinOptions as days (days)}
						<option value={String(days)}>{days === 1 ? '24 jam terakhir' : `${days} hari terakhir`}</option>
					{/each}
				</select>

				<select
					class="h-9 rounded-full border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-600"
					aria-label="Urutkan"
					value={filters.urut}
					onchange={(event) => apply({ urut: event.currentTarget.value as PublicJobFilters['urut'] })}
				>
					<option value="newest">Terbaru</option>
					<option value="salary">Gaji tertinggi</option>
				</select>

				{#if hasAnyFilter}
					<button
						type="button"
						class="inline-flex h-9 items-center justify-center gap-1 rounded-full px-3 text-[13px] font-semibold text-slate-500 hover:text-slate-800"
						onclick={resetFilters}
					>
						<RotateCcw size={13} /> Reset
					</button>
				{/if}
			</div>
		</form>

		<section bind:this={listTop} class="scroll-mt-24 pt-5" aria-labelledby="job-results" aria-busy={loading}>
			<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
				<h2 id="job-results" class="text-sm text-slate-500">
					{#if result}
						{#if total === 0}
							Tidak ada lowongan
						{:else}
							Menampilkan <strong class="text-slate-800">{firstIndex}–{lastIndex}</strong> dari
							<strong class="text-slate-800">{total.toLocaleString('id-ID')}</strong> lowongan
						{/if}
					{/if}
				</h2>
				{#if filters.q.trim()}
					<button type="button" class="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800" onclick={() => { searchText = ''; void apply({ q: '' }); }}>
						"{filters.q.trim()}" <X size={12} />
					</button>
				{/if}
			</div>

			{#if data.error}
				<div class="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center text-sm text-slate-500">
					<p>{data.error}</p>
					<button type="button" class="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-2 font-semibold text-slate-700" onclick={() => goto(jobFiltersHref(filters), { refreshAll: true, reset: false })}>
						Coba lagi
					</button>
				</div>
			{:else if jobs.length === 0}
				<div class="rounded-2xl border border-dashed border-slate-300 px-5 py-12 text-center text-sm text-slate-500">
					{#if filters.hal > 1 && total > 0}
						<p>Halaman ini sudah kosong.</p>
						<button type="button" class="mt-3 font-semibold text-blue-700" onclick={() => goPage(1)}>Kembali ke halaman 1</button>
					{:else}
						<p>Belum ada lowongan yang cocok dengan pencarianmu.</p>
						{#if hasAnyFilter}
							<button type="button" class="mt-3 font-semibold text-blue-700" onclick={resetFilters}>Hapus semua filter</button>
						{/if}
					{/if}
				</div>
			{:else}
				<div class="grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 sm:gap-4 lg:grid-cols-3" class:opacity-50={loading}>
					{#each jobs as job (job.id)}
						<PublicJobCard {job} />
					{/each}
				</div>

				{#if totalPages > 1}
					<nav class="mt-8 flex items-center justify-center gap-1" aria-label="Halaman lowongan">
						<a
							href={jobFiltersHref({ ...filters, hal: Math.max(1, filters.hal - 1) })}
							class="pager {filters.hal <= 1 ? 'pointer-events-none opacity-40' : ''}"
							aria-label="Halaman sebelumnya"
							aria-disabled={filters.hal <= 1}
							onclick={(event) => { event.preventDefault(); goPage(filters.hal - 1); }}
						>
							<ChevronLeft size={17} />
						</a>
						{#each paginationItems(filters.hal, totalPages) as item, index (index)}
							{#if item === '…'}
								<span class="px-1 text-slate-400">…</span>
							{:else}
								<a
									href={jobFiltersHref({ ...filters, hal: item })}
									class="pager {item === filters.hal ? 'pager-active' : ''}"
									aria-current={item === filters.hal ? 'page' : undefined}
									onclick={(event) => { event.preventDefault(); goPage(item); }}
								>
									{item}
								</a>
							{/if}
						{/each}
						<a
							href={jobFiltersHref({ ...filters, hal: Math.min(totalPages, filters.hal + 1) })}
							class="pager {filters.hal >= totalPages ? 'pointer-events-none opacity-40' : ''}"
							aria-label="Halaman berikutnya"
							aria-disabled={filters.hal >= totalPages}
							onclick={(event) => { event.preventDefault(); goPage(filters.hal + 1); }}
						>
							<ChevronRight size={17} />
						</a>
					</nav>
				{/if}
			{/if}
		</section>
	</main>

	<Footer />
</div>

<style>
	.pager {
		display: inline-grid;
		min-width: 38px;
		height: 38px;
		padding: 0 6px;
		place-items: center;
		border: 1px solid #e4e3ec;
		border-radius: 10px;
		background: white;
		color: #3f4058;
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
	}

	.pager:hover {
		border-color: #b9cbef;
	}

	.pager-active {
		border-color: var(--purple);
		background: var(--purple);
		color: white;
	}
</style>
