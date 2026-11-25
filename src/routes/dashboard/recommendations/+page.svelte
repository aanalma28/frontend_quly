<script lang="ts">
	import { onMount } from 'svelte';
	import {
		AlertTriangle,
		ArrowRight,
		BriefcaseBusiness,
		Coins,
		MapPin,
		Settings2,
		SlidersHorizontal,
		Sparkles
	} from '@lucide/svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import { getMyBenefitsApi, type UserBenefitQuota } from '#lib/services/billingApi.js';
	import { getJobPreferencesApi, type JobPreferences } from '#lib/services/jobPreferencesApi.js';
	import {
		getJobRecommendationsApi,
		type RecommendationMeta,
		type RecommendedJob
	} from '#lib/services/jobRecommendationApi.js';
	import { ApiError } from '#lib/utils/api.js';
	import { isUnlimitedQuota, formatNumber } from '#lib/utils/billing.js';

	const limitOptions = [5, 10, 20, 50];

	let loadingBenefits = $state(true);
	let preferencesLoading = $state(true);
	let requesting = $state(false);
	let benefitsError = $state<string | null>(null);
	let preferencesError = $state<string | null>(null);
	let requestError = $state<string | null>(null);
	let notice = $state<string | null>(null);
	let benefit = $state<UserBenefitQuota | null>(null);
	let preferences = $state<JobPreferences | null>(null);
	let items = $state<RecommendedJob[]>([]);
	let meta = $state<RecommendationMeta | null>(null);
	let limit = $state(10);

	const displayedBenefit = $derived(meta?.quota ?? benefit);
	const benefitRemaining = $derived(
		displayedBenefit ? (isUnlimitedQuota(displayedBenefit.limit) ? -1 : displayedBenefit.remaining) : 0
	);
	const canRequest = $derived(
		Boolean(displayedBenefit) && benefitRemaining !== 0
	);
	const fairUsePercent = $derived(
		displayedBenefit?.fairUse && displayedBenefit.fairUse.limit > 0
			? Math.min(100, Math.max(0, (displayedBenefit.fairUse.used / displayedBenefit.fairUse.limit) * 100))
			: 0
	);

	function errorText(value: unknown, fallback: string): string {
		return value instanceof Error ? value.message : fallback;
	}

	function resetAtLabel(value: string | null | undefined): string {
		if (!value) return 'Tidak ada tanggal reset';
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return 'Tidak ada tanggal reset';
		return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(date);
	}

	function salaryLabel(job: RecommendedJob): string {
		if (job.isSalaryConfidential) return 'Gaji dirahasiakan';
		if (job.salaryMin == null && job.salaryMax == null) return 'Gaji tidak dicantumkan';
		const formatter = (value: number) => {
			try {
				return new Intl.NumberFormat('id-ID', {
					style: 'currency',
					currency: job.salaryCurrency || 'IDR',
					maximumFractionDigits: 0
				}).format(value);
			} catch {
				return `Rp ${formatNumber(value)}`;
			}
		};
		if (job.salaryMin != null && job.salaryMax != null) {
			return job.salaryMin === job.salaryMax
				? formatter(job.salaryMin)
				: `${formatter(job.salaryMin)} – ${formatter(job.salaryMax)}`;
		}
		return formatter((job.salaryMin ?? job.salaryMax) as number);
	}

	function scoreTone(score: number): string {
		if (score >= 80) return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
		if (score >= 60) return 'bg-indigo-50 text-indigo-700 ring-indigo-200';
		if (score >= 40) return 'bg-amber-50 text-amber-700 ring-amber-200';
		return 'bg-rose-50 text-rose-700 ring-rose-200';
	}

	async function loadBenefits() {
		loadingBenefits = true;
		benefitsError = null;
		try {
			const response = await getMyBenefitsApi();
			benefit = response.benefits.find((item) => item.code === 'JOB_RECOMMENDATION') ?? null;
		} catch (error) {
			benefitsError = errorText(error, 'Kuota rekomendasi belum dapat dimuat.');
		} finally {
			loadingBenefits = false;
		}
	}

	async function loadPreferences() {
		preferencesLoading = true;
		preferencesError = null;
		try {
			const response = await getJobPreferencesApi();
			preferences = response.preferences;
		} catch (error) {
			preferencesError = errorText(error, 'Preferensi lowongan belum dapat dimuat.');
		} finally {
			preferencesLoading = false;
		}
	}

	async function requestRecommendations() {
		if (requesting || !canRequest) return;
		requesting = true;
		requestError = null;
		notice = null;
		try {
			const response = await getJobRecommendationsApi({ limit });
			items = response.items;
			meta = response.meta;
			await loadBenefits();
			if (response.items.length < response.meta.requested) {
				notice =
					response.meta.availability?.note ??
					'Rekomendasi diberikan secara best-effort; jumlah hasil bisa lebih sedikit dari yang diminta.';
			}
			if (response.meta.failedCount > 0 && response.items.length > 0) {
				notice = `${response.meta.failedCount} lowongan gagal dinilai, tetapi hasil lain tetap ditampilkan.`;
			}
		} catch (error) {
			if (error instanceof ApiError) {
				if (error.code === 'FAIR_USE_EXHAUSTED' || error.code === 'JOB_RECOMMENDATION_QUOTA_EXHAUSTED') {
					requestError = `${error.message} Kuota akan tersedia lagi setelah tanggal reset.`;
				} else if (error.code === 'JOB_RECOMMENDATION_QUOTA_NOT_CONFIGURED') {
					requestError = 'Fitur rekomendasi belum aktif di paketmu. Hubungi admin atau pilih paket lain.';
				} else if (error.status === 400) {
					requestError = `${error.message} Lengkapi profil CV dan selesaikan psikotes terlebih dahulu.`;
				} else {
					requestError = error.message;
				}
			} else {
				requestError = errorText(error, 'Rekomendasi loker belum dapat dimuat.');
			}
		} finally {
			requesting = false;
		}
	}

	onMount(() => {
		void Promise.all([loadBenefits(), loadPreferences()]);
	});
</script>

<svelte:head>
	<title>Rekomendasi Loker | Quly</title>
	<meta
		name="description"
		content="Dapatkan rekomendasi lowongan berdasarkan preferensi, CV, dan hasil psikotesmu."
	/>
</svelte:head>

<div class="space-y-6">
	<header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div>
			<p class="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
				<Sparkles size={14} /> Smart filtering
			</p>
			<h1 class="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
				Rekomendasi lowongan
			</h1>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
				Lowongan difilter berdasarkan preferensi, lalu AI menghitung kecocokan dengan CV dan
				hasil psikotesmu. Setiap lowongan yang baru dinilai memakai satu kuota rekomendasi.
			</p>
		</div>
		<a
			href="/dashboard/job-preferences"
			class="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700"
		>
			<Settings2 size={14} /> Atur preferensi
		</a>
	</header>

	<div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
		<div class="space-y-5">
			<section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div>
						<h2 class="text-base font-bold text-slate-950">Siap mencari rekomendasi?</h2>
						<p class="mt-1 text-xs leading-5 text-slate-500">
							AI akan memilih lowongan yang relevan dan menilai kecocokannya. Hasil bersifat
							best-effort dan tidak selalu memenuhi jumlah yang diminta.
						</p>
					</div>
					<span class="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
						{limit} target
					</span>
				</div>

				{#if benefitsError}
					<div class="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
						<span>{benefitsError}</span>
						<button type="button" onclick={() => void loadBenefits()} class="font-semibold underline">
							Coba lagi
						</button>
					</div>
				{:else if loadingBenefits}
					<div class="mt-4 flex items-center gap-2 text-xs text-slate-500">
						<Spinner label="Memuat kuota rekomendasi" /> Memuat kuota rekomendasi...
					</div>
				{:else if !benefit}
					<div class="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
						Benefit <strong>JOB_RECOMMENDATION</strong> belum tersedia di paketmu. Hubungi admin
						atau pilih paket lain.
					</div>
				{:else}
					<div class="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
						<div class="flex flex-wrap items-baseline justify-between gap-2">
							<div>
								<p class="text-xs font-bold text-indigo-900">{benefit.name}</p>
								<p class="mt-0.5 text-[10px] text-indigo-700/70">
									{isUnlimitedQuota(benefit.limit)
										? 'Tanpa batas'
										: `${formatNumber(benefit.remaining)} / ${formatNumber(benefit.limit)} rekomendasi tersisa`}
								</p>
							</div>
							<span class="text-[10px] text-indigo-700/70">
								Reset {resetAtLabel(benefit.resetAt)}
							</span>
						</div>
						{#if benefit.fairUse}
							<div class="mt-3">
								<div class="flex items-center justify-between text-[10px] text-indigo-700/70">
									<span>Fair use</span>
									<span>{formatNumber(benefit.fairUse.used)} / {formatNumber(benefit.fairUse.limit)}</span>
								</div>
								<div class="mt-1 h-1.5 overflow-hidden rounded-full bg-indigo-100">
									<div
										class="h-full rounded-full {benefit.fairUse.remaining <= 0 ? 'bg-rose-500' : 'bg-indigo-500'}"
										style:width={`${fairUsePercent}%`}
									></div>
								</div>
							</div>
						{/if}
					</div>

					<div class="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
						<label class="flex items-center gap-2 text-xs font-medium text-slate-600">
							Jumlah
							<select bind:value={limit} class="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-indigo-300">
								{#each limitOptions as option}
									<option value={option}>{option} lowongan</option>
								{/each}
							</select>
						</label>
						<button
							type="button"
							onclick={() => void requestRecommendations()}
							disabled={requesting || !canRequest}
							class="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto"
						>
							{#if requesting}<Spinner label="Mencari rekomendasi" />{:else}<Sparkles size={14} />{/if}
							Cari rekomendasi
						</button>
					</div>
					{#if !canRequest && benefit.remaining <= 0}
						<p class="mt-2 text-[10px] text-rose-600">
							Kuota rekomendasi habis. Fitur aktif kembali setelah tanggal reset.
						</p>
					{/if}
				{/if}

				{#if requestError}
					<div class="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700" role="alert">
						{requestError}
					</div>
				{/if}
				{#if notice}
					<div class="mt-4 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2.5 text-xs leading-5 text-sky-800" role="status">
						{notice}
					</div>
				{/if}
			</section>

			{#if meta}
				<div class="flex flex-wrap gap-2 text-[10px] text-slate-500">
					<span>{meta.catalogCount} katalog</span>
					<span>·</span>
					<span>{meta.preFilteredCount} lolos filter</span>
					<span>·</span>
					<span>{meta.scoredCount} dinilai AI</span>
					<span>·</span>
					<span>{meta.cachedCount} skor tersimpan</span>
					{#if meta.failedCount > 0}
						<span>·</span>
						<span class="text-amber-600">{meta.failedCount} gagal dinilai</span>
					{/if}
				</div>
			{/if}

			{#if items.length === 0}
				<div class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
					<span class="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
						<BriefcaseBusiness size={22} />
					</span>
					<h2 class="mt-3 text-sm font-bold text-slate-900">Belum ada rekomendasi</h2>
					<p class="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
						Tekan <strong>Cari rekomendasi</strong> untuk meminta AI memilih lowongan yang
						paling sesuai dengan preferensimu.
					</p>
				</div>
			{:else}
				<div class="grid gap-3 xl:grid-cols-2">
					{#each items as job (job.id)}
						<article class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
							<div class="flex items-start justify-between gap-3">
								<div class="min-w-0">
									<h2 class="text-sm font-bold text-slate-950">{job.jobTitle}</h2>
									<p class="mt-0.5 text-xs text-slate-500">{job.companyName}</p>
								</div>
								<div class="flex shrink-0 flex-col items-end gap-1">
									{#if job.matchScore}
										<span class="rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset {scoreTone(job.matchScore.score)}">
											Skor {job.matchScore.score}
										</span>
									{/if}
									{#if job.scoringSource}
										<span class="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500">
											{job.scoringSource === 'CACHED' ? 'Skor tersimpan' : 'AI'}
										</span>
									{/if}
								</div>
							</div>
							<div class="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
								<span class="inline-flex items-center gap-1"><MapPin size={12} /> {job.location || 'Lokasi tidak dicantumkan'}</span>
								<span class="inline-flex items-center gap-1 font-semibold text-slate-700"><Coins size={12} /> {salaryLabel(job)}</span>
								{#if job.workplaceType}<span>{job.workplaceType}</span>{/if}
							</div>
							{#if job.matchScore?.summary}
								<p class="mt-3 line-clamp-2 text-xs leading-5 text-slate-600">{job.matchScore.summary}</p>
							{/if}
							{#if (job.matchScore?.matchedSkills ?? []).length > 0}
								<div class="mt-3 flex flex-wrap gap-1">
									{#each (job.matchScore?.matchedSkills ?? []).slice(0, 4) as skill}
										<span class="rounded bg-emerald-50 px-2 py-0.5 text-[9px] font-medium text-emerald-700">{skill}</span>
									{/each}
								</div>
							{/if}
							<div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[10px] text-slate-400">
								<span>{job.sourceDetail ?? job.sourceType ?? 'Quly'}</span>
								<a href="/dashboard/manual-hub" class="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline">
									Buka pusat lowongan <ArrowRight size={12} />
								</a>
							</div>
						</article>
					{/each}
				</div>
			{/if}
		</div>

		<aside class="space-y-4 lg:sticky lg:top-24">
			<section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
				<div class="flex items-center gap-2">
					<span class="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
						<SlidersHorizontal size={16} />
					</span>
					<h2 class="text-sm font-bold text-slate-950">Preferensi aktif</h2>
				</div>
				{#if preferencesLoading}
					<p class="mt-3 text-xs text-slate-500">Memuat preferensi...</p>
				{:else if preferencesError}
					<p class="mt-3 text-xs leading-5 text-rose-700">{preferencesError}</p>
					<a href="/dashboard/job-preferences" class="mt-2 inline-flex text-xs font-semibold text-indigo-700 hover:underline">
						Atur preferensi
					</a>
				{:else if preferences}
					{#if preferences.openToAnyRole}
						<p class="mt-3 rounded-lg bg-indigo-50 px-3 py-2 text-[11px] leading-5 text-indigo-800">
							Mode <strong>Kerja apa saja</strong> aktif.
						</p>
					{/if}
					<dl class="mt-3 space-y-2 text-[11px]">
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500">Target role</dt>
							<dd class="text-right font-medium text-slate-800">{preferences.targetRole ?? '—'}</dd>
						</div>
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500">Kategori</dt>
							<dd class="text-right font-medium text-slate-800">{preferences.jobCategory ?? '—'}</dd>
						</div>
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500">Lokasi</dt>
							<dd class="text-right font-medium text-slate-800">{preferences.preferredLocations?.join(', ') || preferences.targetDomicile || '—'}</dd>
						</div>
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500">Work mode</dt>
							<dd class="text-right font-medium text-slate-800">{preferences.preferredWorkplaceTypes?.join(', ') || '—'}</dd>
						</div>
						<div class="flex justify-between gap-2">
							<dt class="text-slate-500">Keyword</dt>
							<dd class="text-right font-medium text-slate-800">{preferences.preferredKeywords?.join(', ') || '—'}</dd>
						</div>
					</dl>
					<a href="/dashboard/job-preferences" class="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">
						Ubah preferensi <ArrowRight size={12} />
					</a>
				{:else}
					<p class="mt-3 text-xs text-slate-500">Belum ada preferensi tersimpan.</p>
					<a href="/dashboard/job-preferences" class="mt-2 inline-flex text-xs font-semibold text-indigo-700 hover:underline">
						Atur preferensi
					</a>
				{/if}
			</section>

			<section class="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
				<p class="flex items-center gap-1.5 text-xs font-bold text-amber-900">
					<AlertTriangle size={14} /> Best-effort
				</p>
				<p class="mt-1 text-[11px] leading-5 text-amber-800">
					Jumlah rekomendasi tidak dijamin. Jika stok lowongan spesialis sedikit, Quly tidak
					memaksa menampilkan lowongan acak hanya untuk memenuhi kuota.
				</p>
			</section>
		</aside>
	</div>
</div>
