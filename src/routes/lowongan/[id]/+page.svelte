<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ArrowLeft,
		ArrowUpRight,
		Briefcase,
		CalendarDays,
		ExternalLink,
		GraduationCap,
		Image as ImageIcon,
		MapPin,
		Maximize2,
		Send,
		Sparkles
	} from '@lucide/svelte';
	import Navbar from '#lib/components/landing/Navbar.svelte';
	import Footer from '#lib/components/landing/Footer.svelte';
	import ImageViewer from '#lib/components/ui/ImageViewer.svelte';
	import { auth } from '#lib/stores/auth.js';
	import { getAssetUrl } from '#lib/utils/api.js';
	import {
		employmentLabels,
		formatJobDate,
		formatJobSalary,
		formatPostedAgo,
		schemaEmploymentType,
		workplaceLabels
	} from '#lib/utils/jobFormat.js';
	import '#lib/components/landing/landing.css';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const job = $derived(data.job);
	const posterUrl = $derived(getAssetUrl(job.localImagePath));
	const sourceLink = $derived(job.source?.url ?? job.sourceUrl ?? null);
	const sourceName = $derived(
		job.sourceType === 'USER_EXTRACTION'
			? 'Dibagikan pengguna Quly'
			: (job.source?.name ?? job.sourceDetail ?? 'Sumber eksternal')
	);
	const salary = $derived(formatJobSalary(job, false));
	const skills = $derived(job.requirements?.skills?.filter(Boolean) ?? []);
	const education = $derived(job.requirements?.education ?? job.minEducation);
	const experience = $derived(job.requirements?.minExperienceYears ?? job.minExperienceYears);
	const rawText = $derived(job.rawContent?.trim() || null);
	const loggedIn = $derived($auth.isAuthenticated);

	let posterOpen = $state(false);
	let rawExpanded = $state(false);
	let backHref = $state('/lowongan');

	const description = $derived(
		`${job.jobTitle} di ${job.companyName}, ${job.location}. ${job.jobDescriptionSummary}`.slice(0, 158)
	);

	const jobPostingData = $derived({
		'@context': 'https://schema.org',
		'@type': 'JobPosting',
		title: job.jobTitle,
		description: job.jobDescriptionSummary,
		datePosted: job.scrapedAt,
		...(job.expiresAt ? { validThrough: job.expiresAt } : {}),
		...(schemaEmploymentType[job.employmentType]
			? { employmentType: schemaEmploymentType[job.employmentType] }
			: {}),
		hiringOrganization: { '@type': 'Organization', name: job.companyName },
		...(job.workplaceType === 'REMOTE'
			? { jobLocationType: 'TELECOMMUTE', applicantLocationRequirements: { '@type': 'Country', name: 'Indonesia' } }
			: {
					jobLocation: {
						'@type': 'Place',
						address: { '@type': 'PostalAddress', addressLocality: job.location, addressCountry: 'ID' }
					}
				}),
		...(salary && job.salaryMin
			? {
					baseSalary: {
						'@type': 'MonetaryAmount',
						currency: job.salaryCurrency || 'IDR',
						value: {
							'@type': 'QuantitativeValue',
							minValue: job.salaryMin,
							...(job.salaryMax ? { maxValue: job.salaryMax } : {}),
							unitText: 'MONTH'
						}
					}
				}
			: {})
	});

	onMount(() => {
		document.documentElement.classList.add('landing-page');
		// Return to the exact list page/filters the visitor came from.
		try {
			const referrer = new URL(document.referrer);
			if (referrer.origin === location.origin && referrer.pathname === '/lowongan') {
				backHref = `/lowongan${referrer.search}`;
			}
		} catch {
			// No referrer: keep the default list.
		}
		return () => document.documentElement.classList.remove('landing-page');
	});
</script>

<svelte:head>
	<title>{job.jobTitle} — {job.companyName} | Lowongan Quly</title>
	<meta name="description" content={description} />
	<link rel="canonical" href="https://quly.web.id/lowongan/{job.id}" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="{job.jobTitle} — {job.companyName}" />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="https://quly.web.id/lowongan/{job.id}" />
	{#if posterUrl}
		<meta property="og:image" content={posterUrl} />
	{/if}
	{@html `<script type="application/ld+json">${JSON.stringify(jobPostingData).replace(/</g, '\\u003c')}</script>`}
</svelte:head>

<div class="landing" style="overflow: visible; overflow-x: clip">
	<Navbar />

	<main class="mx-auto w-[min(1120px,calc(100%-32px))] pb-20 pt-6 sm:w-[min(1120px,calc(100%-64px))] sm:pt-10">
		<a href={backHref} class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
			<ArrowLeft size={16} /> Kembali ke daftar lowongan
		</a>

		<div class="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
			<article class="min-w-0 space-y-5">
				<header class="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_6px_20px_rgb(44_39_81/4%)] sm:p-6">
					<p class="text-sm font-semibold text-blue-700">{job.companyName}</p>
					<h1 class="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[30px]">
						{job.jobTitle}
					</h1>
					<div class="mt-4 flex flex-wrap gap-2 text-[13px] font-semibold">
						<span class="chip"><MapPin size={14} /> {job.location}</span>
						{#if workplaceLabels[job.workplaceType]}
							<span class="chip"><Briefcase size={14} /> {workplaceLabels[job.workplaceType]}</span>
						{/if}
						{#if employmentLabels[job.employmentType]}
							<span class="chip">{employmentLabels[job.employmentType]}</span>
						{/if}
						{#if salary}
							<span class="chip bg-emerald-50! text-emerald-700!">{salary}</span>
						{/if}
					</div>
					<p class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
						<span class="inline-flex items-center gap-1"><CalendarDays size={13} /> Diposting {formatPostedAgo(job.scrapedAt).toLowerCase()}</span>
						{#if job.expiresAt}
							<span>Ditutup {formatJobDate(job.expiresAt)}</span>
						{/if}
					</p>
				</header>

				<section class="card">
					<h2>Deskripsi pekerjaan</h2>
					<p class="whitespace-pre-line text-sm leading-relaxed text-slate-600">{job.jobDescriptionSummary}</p>
				</section>

				{#if education || experience || skills.length > 0}
					<section class="card">
						<h2>Kualifikasi</h2>
						<dl class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
							{#if education}
								<div class="flex gap-2">
									<GraduationCap size={17} class="mt-0.5 shrink-0 text-slate-400" />
									<div><dt class="text-xs text-slate-400">Pendidikan minimal</dt><dd class="font-semibold text-slate-700">{education}</dd></div>
								</div>
							{/if}
							{#if experience !== null && experience !== undefined}
								<div class="flex gap-2">
									<Briefcase size={17} class="mt-0.5 shrink-0 text-slate-400" />
									<div>
										<dt class="text-xs text-slate-400">Pengalaman</dt>
										<dd class="font-semibold text-slate-700">{experience > 0 ? `Minimal ${experience} tahun` : 'Fresh graduate dipersilakan'}</dd>
									</div>
								</div>
							{/if}
						</dl>
						{#if skills.length > 0}
							<div class="mt-4 flex flex-wrap gap-1.5">
								{#each skills as skill (skill)}
									<span class="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">{skill}</span>
								{/each}
							</div>
						{/if}
					</section>
				{/if}

				{#if job.applicationInstructions}
					<section class="card">
						<h2>Cara melamar</h2>
						<p class="whitespace-pre-line text-sm leading-relaxed text-slate-600">{job.applicationInstructions}</p>
					</section>
				{/if}

				<section class="card" aria-labelledby="source-title">
					<h2 id="source-title">Sumber asli lowongan</h2>
					<p class="-mt-1 mb-4 text-xs text-slate-400">
						{sourceName}. Selalu cocokkan dengan sumber aslinya sebelum melamar.
					</p>

					{#if posterUrl}
						<button
							type="button"
							class="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
							onclick={() => (posterOpen = true)}
							aria-label="Buka poster dalam ukuran penuh"
						>
							<img src={posterUrl} alt="Poster lowongan {job.jobTitle}" loading="lazy" class="mx-auto max-h-[560px] w-auto object-contain" />
							<span class="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition group-hover:bg-slate-900">
								<Maximize2 size={13} /> Perbesar &amp; geser
							</span>
						</button>
					{/if}

					{#if rawText}
						<div class="mt-4">
							<p class="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">Teks asli</p>
							<p
								class="whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] leading-relaxed text-slate-700 {rawExpanded
									? ''
									: 'line-clamp-[12]'}"
							>
								{rawText}
							</p>
							{#if rawText.split('\n').length > 12 || rawText.length > 900}
								<button type="button" class="mt-1.5 text-xs font-semibold text-blue-700" onclick={() => (rawExpanded = !rawExpanded)}>
									{rawExpanded ? 'Tampilkan lebih sedikit' : 'Tampilkan semua'}
								</button>
							{/if}
						</div>
					{/if}

					{#if sourceLink}
						<a href={sourceLink} target="_blank" rel="noopener noreferrer nofollow" class="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900">
							<ExternalLink size={15} /> Buka halaman sumber
						</a>
					{/if}

					{#if !posterUrl && !rawText && !sourceLink}
						<p class="flex items-center gap-2 text-sm text-slate-400"><ImageIcon size={16} /> Sumber asli belum tersedia untuk lowongan ini.</p>
					{/if}
				</section>
			</article>

			<aside class="lg:sticky lg:top-6">
				<div class="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50 to-white p-5 shadow-[0_6px_20px_rgb(27_77_177/8%)]">
					<p class="flex items-center gap-1.5 text-sm font-bold text-blue-900"><Sparkles size={16} /> Lamar lebih cepat dengan Quly</p>
					<ul class="mt-3 space-y-1.5 text-[13px] leading-relaxed text-slate-600">
						<li>• Cek kecocokan lowongan ini dengan CV-mu</li>
						<li>• Email lamaran disusun AI sesuai format lowongan</li>
						<li>• Kirim otomatis dari Gmail-mu dan pantau statusnya</li>
					</ul>
					{#if loggedIn}
						<a href="/dashboard" class="cta mt-4">
							<Send size={15} /> Lamar dari dashboard
						</a>
					{:else}
						<a href="/auth/register" class="cta mt-4">
							Daftar gratis &amp; lamar <ArrowUpRight size={15} />
						</a>
						<p class="mt-2 text-center text-xs text-slate-500">
							Sudah punya akun? <a href="/auth/login" class="font-semibold text-blue-700">Masuk</a>
						</p>
					{/if}
				</div>
			</aside>
		</div>
	</main>

	<Footer />
</div>

{#if posterOpen && posterUrl}
	<ImageViewer src={posterUrl} alt="Poster lowongan {job.jobTitle}" onclose={() => (posterOpen = false)} />
{/if}

<style>
	.card {
		border: 1px solid rgb(226 232 240 / 80%);
		border-radius: 16px;
		background: white;
		padding: 20px;
		box-shadow: 0 6px 20px rgb(44 39 81 / 4%);
	}

	@media (min-width: 640px) {
		.card {
			padding: 24px;
		}
	}

	.card h2 {
		margin: 0 0 12px;
		color: #1e1f36;
		font-size: 16px;
		font-weight: 800;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 10px;
		border-radius: 999px;
		background: #f1f5f9;
		color: #475569;
	}

	.cta {
		display: flex;
		height: 44px;
		align-items: center;
		justify-content: center;
		gap: 6px;
		border-radius: 12px;
		background: var(--purple);
		color: white;
		font-size: 14px;
		font-weight: 700;
		text-decoration: none;
		transition: background 150ms ease;
	}

	.cta:hover {
		background: var(--purple-dark);
	}
</style>
