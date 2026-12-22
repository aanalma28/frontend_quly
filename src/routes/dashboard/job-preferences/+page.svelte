<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowRight, BriefcaseBusiness, CheckCircle2, MapPin, RefreshCw, Save, SlidersHorizontal } from '@lucide/svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import { getJobPreferencesApi, updateJobPreferencesApi, type PreferredWorkplaceType } from '#lib/services/jobPreferencesApi.js';
	import { formatNumber } from '#lib/utils/billing.js';
	import { trackJobPreferencesSaved } from '#lib/utils/analytics.js';

	const workplaceOptions: Array<{ value: PreferredWorkplaceType; label: string }> = [
		{ value: 'REMOTE', label: 'Remote' },
		{ value: 'WFO', label: 'WFO' },
		{ value: 'HYBRID', label: 'Hybrid' }
	];
	const educationOptions = ['', 'SMA/SMK', 'D1/D2', 'D3', 'D4', 'S1', 'S2', 'S3'];

	let loading = $state(true);
	let saving = $state(false);
	let error = $state<string | null>(null);
	let success = $state<string | null>(null);

	let targetRole = $state('');
	let jobCategory = $state('');
	let targetDomicile = $state('');
	let preferredLocations = $state('');
	let preferredKeywords = $state('');
	let minSalary = $state('');
	let openToAnyRole = $state(false);
	let highestEducationLevel = $state('');
	let preferredWorkplaceTypes = $state<PreferredWorkplaceType[]>([]);

	function errorText(value: unknown, fallback: string): string {
		return value instanceof Error ? value.message : fallback;
	}

	function listFromText(value: string): string[] {
		return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))];
	}

	function applyPreferences(preferences: Awaited<ReturnType<typeof getJobPreferencesApi>>['preferences']) {
		targetRole = preferences.targetRole ?? '';
		jobCategory = preferences.jobCategory ?? '';
		targetDomicile = preferences.targetDomicile ?? '';
		preferredLocations = (preferences.preferredLocations ?? []).join(', ');
		preferredKeywords = (preferences.preferredKeywords ?? []).join(', ');
		minSalary = preferences.minSalaryIdr == null ? '' : String(preferences.minSalaryIdr);
		openToAnyRole = preferences.openToAnyRole;
		highestEducationLevel = preferences.highestEducationLevel ?? '';
		preferredWorkplaceTypes = (preferences.preferredWorkplaceTypes ?? []).filter(
			(value): value is PreferredWorkplaceType =>
				value === 'REMOTE' || value === 'WFO' || value === 'HYBRID'
		);
	}

	function toggleWorkplace(value: PreferredWorkplaceType) {
		preferredWorkplaceTypes = preferredWorkplaceTypes.includes(value)
			? preferredWorkplaceTypes.filter((item) => item !== value)
			: [...preferredWorkplaceTypes, value];
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await getJobPreferencesApi();
			applyPreferences(response.preferences);
		} catch (caught) {
			error = errorText(caught, 'Preferensi lowongan belum dapat dimuat.');
		} finally {
			loading = false;
		}
	}

	async function save() {
		if (saving) return;
		error = null;
		success = null;

		const locations = listFromText(preferredLocations);
		const keywords = listFromText(preferredKeywords);
		if (locations.length > 10) {
			error = 'Maksimal 10 lokasi preferensi.';
			return;
		}
		if (keywords.length > 20) {
			error = 'Maksimal 20 keyword preferensi.';
			return;
		}
		const salary = minSalary.trim() === '' ? null : Number(minSalary);
		if (salary !== null && (!Number.isFinite(salary) || salary < 0)) {
			error = 'Gaji minimum harus berupa angka 0 atau lebih.';
			return;
		}

		saving = true;
		try {
			const response = await updateJobPreferencesApi({
				targetRole: targetRole.trim() || null,
				jobCategory: jobCategory.trim() || null,
				targetDomicile: targetDomicile.trim() || null,
				preferredWorkplaceTypes,
				preferredLocations: locations,
				preferredKeywords: keywords,
				minSalaryIdr: salary,
				openToAnyRole,
				highestEducationLevel: highestEducationLevel || null
			});
			applyPreferences(response.preferences);
			success = 'Preferensi lowongan berhasil disimpan.';
			trackJobPreferencesSaved({
				open_to_any_role: openToAnyRole,
				workplace_type_count: preferredWorkplaceTypes.length,
				location_count: locations.length,
				keyword_count: keywords.length,
				has_min_salary: salary !== null
			});
		} catch (caught) {
			error = errorText(caught, 'Preferensi lowongan belum dapat disimpan.');
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Preferensi Lowongan | Quly</title>
	<meta
		name="description"
		content="Atur preferensi lowongan kerja untuk rekomendasi yang lebih relevan."
	/>
</svelte:head>

<div class="space-y-6">
	<header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div>
			<p class="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
				<SlidersHorizontal size={14} /> Smart filtering
			</p>
			<h1 class="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
				Preferensi lowongan
			</h1>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
				Preferensi ini dipakai untuk memfilter lowongan sebelum AI menghitung skor kecocokan.
				Semakin jelas preferensimu, semakin relevan rekomendasinya.
			</p>
		</div>
		<a
			href="/dashboard/recommendations"
			class="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700"
		>
			Lihat rekomendasi <ArrowRight size={15} />
		</a>
	</header>

	{#if loading}
		<div class="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
			<Spinner label="Memuat preferensi" /> Memuat preferensi lowongan...
		</div>
	{:else}
		{#if error}
			<div class="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
				{error}
			</div>
		{/if}
		{#if success}
			<div class="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">
				<CheckCircle2 size={16} /> {success}
			</div>
		{/if}

		<div class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
			<div class="space-y-5">
				<section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
					<div class="flex items-center gap-2">
						<span class="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
							<BriefcaseBusiness size={16} />
						</span>
						<h2 class="text-base font-bold text-slate-950">Target karier</h2>
					</div>
					<div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
						<label class="block space-y-1.5 text-xs font-semibold text-slate-600">
							Target role
							<input
								bind:value={targetRole}
								maxlength="160"
								placeholder="Contoh: Backend Engineer"
								class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
							/>
						</label>
						<label class="block space-y-1.5 text-xs font-semibold text-slate-600">
							Kategori pekerjaan
							<input
								bind:value={jobCategory}
								maxlength="160"
								placeholder="Contoh: Technology"
								class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
							/>
						</label>
						<label class="block space-y-1.5 text-xs font-semibold text-slate-600 sm:col-span-2">
							Domisili target
							<input
								bind:value={targetDomicile}
								maxlength="1000"
								placeholder="Contoh: Jakarta Selatan"
								class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
							/>
						</label>
					</div>
				</section>

				<section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
					<div class="flex items-center gap-2">
						<span class="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
							<MapPin size={16} />
						</span>
						<h2 class="text-base font-bold text-slate-950">Lokasi & cara kerja</h2>
					</div>
					<div class="mt-4 space-y-4">
						<div>
							<p class="text-xs font-semibold text-slate-600">Tipe kerja</p>
							<div class="mt-2 flex flex-wrap gap-2">
								{#each workplaceOptions as option}
									<label class="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition {preferredWorkplaceTypes.includes(option.value)
										? 'border-indigo-200 bg-indigo-50 text-indigo-700'
										: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}">
										<input
											type="checkbox"
											checked={preferredWorkplaceTypes.includes(option.value)}
											onchange={() => toggleWorkplace(option.value)}
											class="size-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
										/>
										{option.label}
									</label>
								{/each}
							</div>
						</div>
						<label class="block space-y-1.5 text-xs font-semibold text-slate-600">
							Lokasi preferensi
							<input
								bind:value={preferredLocations}
								placeholder="Jakarta, Bandung, Remote"
								class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
							/>
							<span class="text-[10px] font-normal text-slate-400">Pisahkan dengan koma. Maksimal 10 lokasi.</span>
						</label>
					</div>
				</section>

				<section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
					<h2 class="text-base font-bold text-slate-950">Kriteria tambahan</h2>
					<div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
						<label class="block space-y-1.5 text-xs font-semibold text-slate-600 sm:col-span-2">
							Keyword / skill
							<input
								bind:value={preferredKeywords}
								placeholder="TypeScript, NestJS, API"
								class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
							/>
							<span class="text-[10px] font-normal text-slate-400">Pisahkan dengan koma. Maksimal 20 keyword.</span>
						</label>
						<label class="block space-y-1.5 text-xs font-semibold text-slate-600">
							Gaji minimum (IDR)
							<input
								bind:value={minSalary}
								type="number"
								min="0"
								placeholder="8000000"
								class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
							/>
						</label>
						<label class="block space-y-1.5 text-xs font-semibold text-slate-600">
							Pendidikan tertinggi
							<select
								bind:value={highestEducationLevel}
								class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-100"
							>
								{#each educationOptions as option}
									<option value={option}>{option || 'Tidak ditentukan'}</option>
								{/each}
							</select>
						</label>
					</div>
					<label class="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
						<input
							type="checkbox"
							bind:checked={openToAnyRole}
							class="mt-0.5 size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
						/>
						<span>
							<span class="block text-xs font-semibold text-slate-800">Kerja apa saja</span>
							<span class="mt-0.5 block text-[11px] leading-5 text-slate-500">
								Lewati filter spesialisasi, keyword, lokasi, work mode, dan pendidikan.
							</span>
						</span>
					</label>
				</section>

				<div class="flex flex-wrap items-center justify-end gap-2">
					<button
						type="button"
						onclick={() => void load()}
						disabled={saving}
						class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
					>
						<RefreshCw size={14} /> Muat ulang
					</button>
					<button
						type="button"
						onclick={() => void save()}
						disabled={saving}
						class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
					>
						{#if saving}<Spinner label="Menyimpan preferensi" />{:else}<Save size={14} />{/if}
						Simpan preferensi
					</button>
				</div>
			</div>

			<aside class="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
				<p class="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-600">Cara kerja</p>
				<p class="mt-2 text-xs leading-6 text-indigo-900/80">
					Lowongan difilter dulu berdasarkan preferensi, lalu AI hanya menilai kandidat yang
					belum punya skor. Hasil bersifat best-effort dan mengikuti sisa kuota rekomendasi.
				</p>
				{#if openToAnyRole}
					<p class="mt-3 rounded-lg bg-white/70 px-3 py-2 text-[11px] leading-5 text-indigo-800">
						Mode <strong>Kerja apa saja</strong> aktif. Filter spesialisasi, keyword, lokasi,
						work mode, dan pendidikan akan dilewati.
					</p>
				{/if}
				{#if minSalary.trim() && Number(minSalary) > 0}
					<p class="mt-3 text-[11px] text-indigo-800">
						Gaji minimum: <strong>Rp {formatNumber(Number(minSalary))}</strong>
					</p>
				{/if}
				<a href="/dashboard/recommendations" class="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline">
					Buka rekomendasi <ArrowRight size={13} />
				</a>
			</aside>
		</div>
	{/if}
</div>
