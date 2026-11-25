import { apiRequest } from '#lib/utils/api.js';

export type PreferredWorkplaceType = 'REMOTE' | 'WFO' | 'HYBRID';

export interface JobPreferences {
	id?: string;
	userId?: string;
	targetRole: string | null;
	jobCategory: string | null;
	targetDomicile: string | null;
	preferredWorkplaceTypes: string[];
	preferredLocations: string[];
	preferredKeywords: string[];
	minSalaryIdr: number | null;
	openToAnyRole: boolean;
	highestEducationLevel: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface JobPreferencesResponse {
	user?: { id: string; email: string };
	preferences: JobPreferences;
}

export interface UpdateJobPreferencesInput {
	targetRole?: string | null;
	jobCategory?: string | null;
	targetDomicile?: string | null;
	preferredWorkplaceTypes?: PreferredWorkplaceType[];
	preferredLocations?: string[];
	preferredKeywords?: string[];
	minSalaryIdr?: number | null;
	openToAnyRole?: boolean;
	highestEducationLevel?: string | null;
}

export async function getJobPreferencesApi(): Promise<JobPreferencesResponse> {
	const response = await apiRequest('users/me/job-preferences');
	return (await response.json()) as JobPreferencesResponse;
}

export async function updateJobPreferencesApi(
	input: UpdateJobPreferencesInput
): Promise<JobPreferencesResponse> {
	const response = await apiRequest('users/me/job-preferences', {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(input)
	});
	return (await response.json()) as JobPreferencesResponse;
}
