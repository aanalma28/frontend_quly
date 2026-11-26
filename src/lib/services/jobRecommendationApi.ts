import { apiRequest } from '#lib/utils/api.js';
import type { UserBenefitQuota } from '#lib/services/billingApi.js';
import type { JobListItem } from '#lib/services/jobApi.js';

export type RecommendationScoringSource = 'AI' | 'CACHED' | string;

export interface RecommendedJob extends JobListItem {
	roleFamily?: string | null;
	roleSynonyms?: string[];
	specializationTags?: string[];
	minEducation?: string | null;
	minEducationRank?: number | null;
	minExperienceYears?: number | null;
	hrEmail?: string | null;
	scoringSource?: RecommendationScoringSource;
}

export interface RecommendationAvailability {
	specialistStock: number;
	note: string;
}

export interface RecommendationMeta {
	bestEffort: boolean;
	requested: number;
	maxAiScoring: number;
	catalogCount: number;
	preFilteredCount: number;
	scoredCount: number;
	cachedCount: number;
	failedCount: number;
	quota: UserBenefitQuota | null;
	availability: RecommendationAvailability | null;
}

export interface RecommendationResponse {
	items: RecommendedJob[];
	meta: RecommendationMeta;
}

export interface RecommendationQuery {
	openToAnyRole?: boolean;
	specializations?: string[];
	keywords?: string[];
	locations?: string[];
	workplaceTypes?: string[];
	education?: string;
	limit?: number;
}

export async function getJobRecommendationsApi(
	query: RecommendationQuery = {}
): Promise<RecommendationResponse> {
	const params = new URLSearchParams();
	if (query.openToAnyRole !== undefined) {
		params.set('openToAnyRole', String(query.openToAnyRole));
	}
	for (const specialization of query.specializations ?? []) {
		params.append('specializations', specialization);
	}
	for (const keyword of query.keywords ?? []) {
		params.append('keywords', keyword);
	}
	for (const location of query.locations ?? []) {
		params.append('locations', location);
	}
	for (const workplaceType of query.workplaceTypes ?? []) {
		params.append('workplaceTypes', workplaceType);
	}
	if (query.education) params.set('education', query.education);
	if (query.limit !== undefined) params.set('limit', String(query.limit));

	const suffix = params.toString();
	const response = await apiRequest(`jobs/recommendations${suffix ? `?${suffix}` : ''}`);
	return (await response.json()) as RecommendationResponse;
}
