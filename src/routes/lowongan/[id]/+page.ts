import { error } from '@sveltejs/kit';
import { getPublicJobApi } from '#lib/services/jobApi.js';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => {
	if (!/^[0-9a-f-]{36}$/i.test(params.id)) {
		error(404, 'Lowongan tidak ditemukan');
	}
	const job = await getPublicJobApi(params.id, fetch);
	if (!job) {
		error(404, 'Lowongan tidak ditemukan atau sudah ditutup');
	}
	return { job };
};
