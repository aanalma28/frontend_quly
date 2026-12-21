import assert from 'node:assert/strict';
import test from 'node:test';
import {
	emptyJobFilters,
	jobFiltersHref,
	paginationItems,
	parseJobFilters,
	toPublicJobsQuery
} from '../src/lib/utils/jobFilters.ts';

test('parses valid filters from the URL and ignores junk', () => {
	const filters = parseJobFilters(
		new URLSearchParams('q=backend&lokasi=Jakarta&tipe=REMOTE&jenis=NOPE&waktu=5&urut=gaji&hal=3')
	);
	assert.deepEqual(filters, {
		q: 'backend',
		lokasi: 'Jakarta',
		tipe: 'REMOTE',
		jenis: '',
		waktu: '',
		urut: 'salary',
		hal: 3
	});
	assert.equal(parseJobFilters(new URLSearchParams('hal=-2')).hal, 1);
	assert.equal(parseJobFilters(new URLSearchParams('hal=99999')).hal, 1000);
});

test('round-trips filters through the URL and drops defaults', () => {
	assert.equal(jobFiltersHref(emptyJobFilters), '/lowongan');
	const filters = { ...emptyJobFilters, q: ' data ', jenis: 'INTERNSHIP', waktu: 7, hal: 2 };
	const href = jobFiltersHref(filters);
	assert.equal(href, '/lowongan?q=data&jenis=INTERNSHIP&waktu=7&hal=2');
	assert.deepEqual(parseJobFilters(new URL(href, 'https://quly.web.id').searchParams), {
		...filters,
		q: 'data'
	});
});

test('maps URL filters to the API query', () => {
	const query = toPublicJobsQuery({ ...emptyJobFilters, tipe: 'HYBRID', urut: 'salary', hal: 4 });
	assert.equal(query.page, 4);
	assert.equal(query.workplaceType, 'HYBRID');
	assert.equal(query.sort, 'salary');
	assert.equal(query.limit, 12);
});

test('builds compact pagination with gaps', () => {
	assert.deepEqual(paginationItems(1, 5), [1, 2, 3, 4, 5]);
	assert.deepEqual(paginationItems(1, 20), [1, 2, 3, 4, '…', 20]);
	assert.deepEqual(paginationItems(10, 20), [1, '…', 9, 10, 11, '…', 20]);
	assert.deepEqual(paginationItems(20, 20), [1, '…', 17, 18, 19, 20]);
});
