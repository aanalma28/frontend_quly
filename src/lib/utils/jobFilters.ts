import type {
	JobEmploymentType,
	JobWorkplaceType,
	PublicJobSort,
	PublicJobsQuery
} from '#lib/services/jobApi.js';

/**
 * Filters of the public /lowongan page, kept in the URL (Indonesian keys) so
 * a search can be shared, bookmarked and restored with the back button.
 */
export interface PublicJobFilters {
	q: string;
	lokasi: string;
	tipe: JobWorkplaceType | '';
	jenis: JobEmploymentType | '';
	waktu: number | '';
	urut: PublicJobSort;
	hal: number;
}

export const PUBLIC_JOBS_PAGE_SIZE = 12;
export const PUBLIC_JOBS_MAX_PAGE = 1000;

const workplaceValues = ['REMOTE', 'WFO', 'HYBRID'] as const;
const employmentValues = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'FREELANCE', 'INTERNSHIP'] as const;
export const postedWithinOptions = [1, 3, 7, 14, 30] as const;

export const emptyJobFilters: PublicJobFilters = {
	q: '',
	lokasi: '',
	tipe: '',
	jenis: '',
	waktu: '',
	urut: 'newest',
	hal: 1
};

function oneOf<T extends string>(value: string | null, allowed: readonly T[]): T | '' {
	return value && (allowed as readonly string[]).includes(value) ? (value as T) : '';
}

export function parseJobFilters(params: URLSearchParams): PublicJobFilters {
	const waktu = Number(params.get('waktu'));
	const hal = Math.trunc(Number(params.get('hal')));
	return {
		q: (params.get('q') ?? '').slice(0, 100),
		lokasi: (params.get('lokasi') ?? '').slice(0, 80),
		tipe: oneOf(params.get('tipe'), workplaceValues),
		jenis: oneOf(params.get('jenis'), employmentValues),
		waktu: (postedWithinOptions as readonly number[]).includes(waktu) ? waktu : '',
		urut: params.get('urut') === 'gaji' ? 'salary' : 'newest',
		hal: Number.isFinite(hal) && hal >= 1 ? Math.min(hal, PUBLIC_JOBS_MAX_PAGE) : 1
	};
}

/** Builds `/lowongan?…`, leaving out defaults so URLs stay short. */
export function jobFiltersHref(filters: PublicJobFilters): string {
	const params = new URLSearchParams();
	if (filters.q.trim()) params.set('q', filters.q.trim());
	if (filters.lokasi.trim()) params.set('lokasi', filters.lokasi.trim());
	if (filters.tipe) params.set('tipe', filters.tipe);
	if (filters.jenis) params.set('jenis', filters.jenis);
	if (filters.waktu) params.set('waktu', String(filters.waktu));
	if (filters.urut === 'salary') params.set('urut', 'gaji');
	if (filters.hal > 1) params.set('hal', String(filters.hal));
	const query = params.toString();
	return query ? `/lowongan?${query}` : '/lowongan';
}

export function toPublicJobsQuery(filters: PublicJobFilters): PublicJobsQuery {
	return {
		page: filters.hal,
		limit: PUBLIC_JOBS_PAGE_SIZE,
		search: filters.q,
		location: filters.lokasi,
		workplaceType: filters.tipe,
		employmentType: filters.jenis,
		postedWithinDays: filters.waktu,
		sort: filters.urut
	};
}

export function activeFilterCount(filters: PublicJobFilters): number {
	return [filters.lokasi.trim(), filters.tipe, filters.jenis, filters.waktu].filter(Boolean).length;
}

/** Page numbers with gaps, e.g. [1, '…', 4, 5, 6, '…', 20]. */
export function paginationItems(current: number, total: number): Array<number | '…'> {
	if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
	const pages = new Set([1, total, current - 1, current, current + 1]);
	if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
	if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((page) => pages.add(page));
	const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
	const items: Array<number | '…'> = [];
	for (const page of sorted) {
		const previous = items[items.length - 1];
		if (typeof previous === 'number' && page - previous > 1) items.push('…');
		items.push(page);
	}
	return items;
}
