import { listPublicJobsApi } from '#lib/services/jobApi.js';
import { parseJobFilters, toPublicJobsQuery } from '#lib/utils/jobFilters.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ url, fetch }) => {
	const filters = parseJobFilters(url.searchParams);
	try {
		const result = await listPublicJobsApi(toPublicJobsQuery(filters), fetch);
		return { filters, result, error: null };
	} catch (error) {
		return {
			filters,
			result: null,
			error: error instanceof Error ? error.message : 'Lowongan belum dapat dimuat.'
		};
	}
};
