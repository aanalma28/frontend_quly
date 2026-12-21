/** Display helpers shared by the public job pages and the landing teaser. */

export const workplaceLabels: Record<string, string> = {
	REMOTE: 'Remote',
	WFO: 'WFO',
	HYBRID: 'Hybrid'
};

export const employmentLabels: Record<string, string> = {
	FULL_TIME: 'Full Time',
	PART_TIME: 'Part Time',
	CONTRACT: 'Kontrak',
	FREELANCE: 'Freelance',
	INTERNSHIP: 'Magang'
};

/** Google JobPosting employmentType values. */
export const schemaEmploymentType: Record<string, string> = {
	FULL_TIME: 'FULL_TIME',
	PART_TIME: 'PART_TIME',
	CONTRACT: 'CONTRACTOR',
	FREELANCE: 'CONTRACTOR',
	INTERNSHIP: 'INTERN'
};

interface SalaryFields {
	salaryMin: number | null;
	salaryMax: number | null;
	salaryCurrency: string | null;
	isSalaryConfidential: boolean;
}

export function formatJobSalary(job: SalaryFields, compact = true): string | null {
	if (job.isSalaryConfidential || (!job.salaryMin && !job.salaryMax)) return null;
	const format = (value: number) =>
		new Intl.NumberFormat('id-ID', {
			style: 'currency',
			currency: job.salaryCurrency || 'IDR',
			maximumFractionDigits: compact ? 1 : 0,
			...(compact ? { notation: 'compact' as const } : {})
		}).format(value);
	if (job.salaryMin && job.salaryMax && job.salaryMin !== job.salaryMax) {
		return `${format(job.salaryMin)} – ${format(job.salaryMax)}`;
	}
	return format((job.salaryMin ?? job.salaryMax) as number);
}

export function formatPostedAgo(value: string | null | undefined): string {
	if (!value) return '';
	const date = new Date(value);
	const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
	if (Number.isNaN(days)) return '';
	if (days <= 0) return 'Hari ini';
	if (days === 1) return 'Kemarin';
	if (days < 30) return `${days} hari lalu`;
	return formatJobDate(value);
}

export function formatJobDate(value: string | null | undefined): string {
	if (!value) return '';
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return '';
	return new Intl.DateTimeFormat('id-ID', {
		day: 'numeric',
		month: 'short',
		year: 'numeric'
	}).format(date);
}
