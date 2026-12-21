<script lang="ts">
	import { ArrowRight, Image as ImageIcon, MapPin } from '@lucide/svelte';
	import type { PublicJobItem } from '#lib/services/jobApi.js';
	import {
		employmentLabels,
		formatJobSalary,
		formatPostedAgo,
		workplaceLabels
	} from '#lib/utils/jobFormat.js';

	interface Props {
		job: PublicJobItem;
	}

	let { job }: Props = $props();

	const salary = $derived(formatJobSalary(job));
	const initials = $derived(
		job.companyName
			.replace(/^(PT|CV|Tbk)\.?\s+/i, '')
			.split(/\s+/)
			.slice(0, 2)
			.map((word) => word[0] ?? '')
			.join('')
			.toUpperCase() || '?'
	);
</script>

<a
	href="/lowongan/{job.id}"
	class="group flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_6px_20px_rgb(44_39_81/4%)] transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_14px_32px_rgb(44_39_81/9%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:p-5"
>
	<div class="flex items-start gap-3">
		<div
			class="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-xs font-bold text-blue-700"
			aria-hidden="true"
		>
			{initials}
		</div>
		<div class="min-w-0 flex-1">
			<h3 class="line-clamp-2 text-[15px] font-bold leading-snug text-slate-900 group-hover:text-blue-800">
				{job.jobTitle}
			</h3>
			<p class="mt-0.5 truncate text-[13px] font-medium text-slate-500">{job.companyName}</p>
		</div>
	</div>

	<div class="mt-3 flex flex-wrap gap-1.5 text-[11.5px] font-semibold">
		<span class="inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
			<MapPin size={12} class="shrink-0" /> <span class="truncate">{job.location}</span>
		</span>
		{#if workplaceLabels[job.workplaceType]}
			<span class="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{workplaceLabels[job.workplaceType]}</span>
		{/if}
		{#if employmentLabels[job.employmentType]}
			<span class="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{employmentLabels[job.employmentType]}</span>
		{/if}
		{#if salary}
			<span class="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">{salary}</span>
		{/if}
	</div>

	<p class="mt-3 line-clamp-3 flex-1 text-[13px] leading-relaxed text-slate-500">
		{job.jobDescriptionSummary}
	</p>

	<div class="mt-4 flex items-center justify-between gap-2 text-xs">
		<span class="flex items-center gap-2 text-slate-400">
			{formatPostedAgo(job.scrapedAt)}
			{#if job.hasPoster}
				<span class="inline-flex items-center gap-1 text-slate-500"><ImageIcon size={12} /> Poster</span>
			{/if}
		</span>
		<span class="inline-flex items-center gap-1 font-bold text-blue-700">
			Lihat detail <ArrowRight size={14} class="transition group-hover:translate-x-0.5" />
		</span>
	</div>
</a>
