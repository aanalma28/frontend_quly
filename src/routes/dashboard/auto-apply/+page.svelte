<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import {
		AlertTriangle,
		CheckCircle2,
		Clock3,
		Coins,
		FileText,
		RefreshCw,
		Send,
		Sparkles,
		X
	} from '@lucide/svelte';
	import Spinner from '#lib/components/ui/Spinner.svelte';
	import GmailIcon from '#lib/components/ui/GmailIcon.svelte';
	import ApplicationHistory from '#lib/components/auto-apply/ApplicationHistory.svelte';
	import AutoApplyJobDetailModal from '#lib/components/auto-apply/AutoApplyJobDetailModal.svelte';
	import DocumentSetup from '#lib/components/auto-apply/DocumentSetup.svelte';
	import EmailPreviewDrawer from '#lib/components/auto-apply/EmailPreviewDrawer.svelte';
	import GmailReconnectModal from '#lib/components/auto-apply/GmailReconnectModal.svelte';
	import RoleMatchConsentModal from '#lib/components/auto-apply/RoleMatchConsentModal.svelte';
	import RoleMatchErrorModal from '#lib/components/auto-apply/RoleMatchErrorModal.svelte';
	import ExtractJobModal from '#lib/components/auto-apply/ExtractJobModal.svelte';
	import { loadExtractState } from '#lib/components/auto-apply/extractJobStorage.js';
	import JobChecklist from '#lib/components/auto-apply/JobChecklist.svelte';
	import {
		bookmarkToAutoApplyOption,
		getGmailConnectUrlApi,
		getGmailStatusApi,
		listAutoApplyApplicationsApi,
		prepareAutoApplyApi,
		previewEmailApi,
		updateAutoApplyApplicationStatusApi,
		type AutoApplyApplicationsResponse,
		type AutoApplyJobOption,
		type EmailDraftPreview,
		type EmailPreviewResponse,
		type RoleMatchErrorPayload
	} from '#lib/services/autoApplyApi.js';
	import {
		getMyBenefitsApi,
		type MyBenefitsResponse
	} from '#lib/services/billingApi.js';
	import {
		downloadCvApi,
		listCvsApi,
		uploadCvApi,
		type CvFileMetadata
	} from '#lib/services/cvApi.js';
	import {
		getJobApi,
		listJobsApi,
		scoreJobApi,
		type JobDetail,
		type JobMatchScore,
		type JobScoringResult,
		type JobScoreUsage
	} from '#lib/services/jobApi.js';
	import {
		downloadCertificateApi,
		getSessionsApi,
		type SessionHistoryItem
	} from '#lib/services/psychotestApi.js';
	import { ApiError } from '#lib/utils/api.js';
	import { freeLifetimeRemaining } from '#lib/utils/benefitAccess.js';
	import { formatNumber, isUnlimitedQuota } from '#lib/utils/billing.js';
	import { trackFeatureUsed, trackGmailConnect } from '#lib/utils/analytics.js';

	type Tab = 'prepare' | 'history';
	type Toast = { type: 'success' | 'error' | 'info'; message: string };

	const DRAFT_STORAGE_KEY = 'quly:auto-apply:draft:v1';
	const GMAIL_RESUME_KEY = 'quly:auto-apply:resume-after-gmail';
	const MANUAL_JOBS_KEY = 'quly:auto-apply:manual-jobs:v1';

	interface PersistedAutoApplyDraft {
		version: 1;
		savedAt: string;
		selectedCvId: string;
		selectedPsychotestId: string;
		jobOptions: AutoApplyJobOption[];
		previews: Record<string, EmailDraftPreview>;
		previewOpen: boolean;
		consentQueue: string[];
	}

	let activeTab = $state<Tab>('prepare');
	let toast = $state<Toast | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | null = null;

	let gmailConnected = $state<boolean | null>(null);
	let gmailLoading = $state(true);
	let gmailError = $state<string | null>(null);

	let cvs = $state<CvFileMetadata[]>([]);
	let selectedCvId = $state('');
	let uploadedCvId = $state<string | null>(null);
	let cvPreviewUrl = $state<string | null>(null);
	let loadingCvs = $state(true);
	let uploadingCv = $state(false);
	let cvError = $state<string | null>(null);

	let psychotestSessions = $state<SessionHistoryItem[]>([]);
	let selectedPsychotestId = $state('');
	let loadingPsychotest = $state(true);
	let psychotestError = $state<string | null>(null);

	let jobOptions = $state<AutoApplyJobOption[]>([]);
	let loadingBookmarks = $state(true);
	let bookmarkError = $state<string | null>(null);
	let extractOpen = $state(false);

	let detailOpen = $state(false);
	let detailOption = $state<AutoApplyJobOption | null>(null);
	let jobDetail = $state<JobDetail | null>(null);
	let loadingDetail = $state(false);
	let scoringKey = $state<string | null>(null);
	let selectedScore = $state<JobMatchScore | JobScoringResult | null>(null);
	let selectedScoreUsage = $state<JobScoreUsage | null>(null);
	let scoreMessage = $state<string | null>(null);
	let detailError = $state<string | null>(null);

	let benefits = $state<MyBenefitsResponse | null>(null);
	let benefitsLoading = $state(true);
	let benefitsError = $state<string | null>(null);

	let previewOpen = $state(false);
	let previews = $state<Record<string, EmailDraftPreview>>({});
	let preparing = $state(false);
	let consentQueue = $state<string[]>([]);
	let consentLoading = $state(false);
	let consentError = $state<string | null>(null);
	let matchError = $state<RoleMatchErrorPayload | null>(null);
	let matchErrorApproving = $state(false);
	let gmailReconnectOpen = $state(false);
	let gmailConnecting = $state(false);
	let gmailReconnectError = $state<string | null>(null);

	const hasPersistableDraft = $derived(
		previewOpen &&
			Object.values(previews).some(
				(preview) =>
					!preview.loading &&
					Boolean(
						preview.subject.trim() ||
							preview.body.trim() ||
							preview.consentRequired ||
							preview.blocked
					)
			)
	);

	const consentKey = $derived(consentQueue[0] ?? null);
	const consentOption = $derived(
		consentKey ? (jobOptions.find((option) => option.key === consentKey) ?? null) : null
	);
	const consentPreview = $derived(consentKey ? (previews[consentKey] ?? null) : null);

	let applications = $state<AutoApplyApplicationsResponse | null>(null);
	let applicationsLoading = $state(false);
	let applicationsError = $state<string | null>(null);
	let applicationsPage = $state(1);
	let updatingApplicationId = $state<string | null>(null);

	const emailBenefit = $derived(
		benefits?.benefits.find((benefit) => benefit.code === 'EMAIL_APPLICATION') ?? null
	);
	const selectedOptions = $derived(jobOptions.filter((option) => option.selected));
	const selectedCount = $derived(selectedOptions.length);
	const creditBalance = $derived(benefits?.creditBalance ?? 0);
	const quotaRemaining = $derived(
		emailBenefit
			? isUnlimitedQuota(emailBenefit.limit)
				? Number.MAX_SAFE_INTEGER
				: Math.max(emailBenefit.remaining, 0)
			: 0
	);
	const freeCovered = $derived(
		Math.min(selectedCount, freeLifetimeRemaining(emailBenefit))
	);
	const quotaCovered = $derived(
		emailBenefit && isUnlimitedQuota(emailBenefit.limit)
			? Math.max(0, selectedCount - freeCovered)
			: Math.min(Math.max(0, selectedCount - freeCovered), quotaRemaining)
	);
	const emailCreditCost = $derived(emailBenefit?.creditCost ?? 0);
	const uncoveredCount = $derived(
		Math.max(0, selectedCount - freeCovered - quotaCovered)
	);
	const creditsRequired = $derived(uncoveredCount * emailCreditCost);
	const canUseCreditForOverage = $derived(
		uncoveredCount === 0 ||
			(emailCreditCost > 0 && emailBenefit?.canUseWithCredit !== false)
	);
	const allSelectedEmailsValid = $derived(
		selectedOptions.every((option) => isEmail(option.recipientEmail))
	);
	const missingEmailCount = $derived(
		selectedOptions.filter((option) => !isEmail(option.recipientEmail)).length
	);
	const hasBenefit = $derived(Boolean(emailBenefit));
	const canAfford = $derived(
		hasBenefit && canUseCreditForOverage && creditsRequired <= creditBalance
	);
	const canPrepare = $derived(
		gmailConnected === true &&
			Boolean(selectedCvId) &&
			selectedCount > 0 &&
			allSelectedEmailsValid &&
			canAfford &&
			!preparing
	);
	const blockedReason = $derived.by(() => {
		if (gmailConnected !== true) return 'Hubungkan Gmail terlebih dahulu.';
		if (!selectedCvId) return 'Pilih atau unggah CV utama.';
		if (benefitsLoading) return 'Memeriksa kuota email...';
		if (!hasBenefit) return 'Benefit Email Lamaran belum aktif di paketmu.';
		if (selectedCount === 0) return 'Centang minimal satu loker.';
		if (!allSelectedEmailsValid) return `Lengkapi ${missingEmailCount} email HRD yang kosong.`;
		if (!canAfford) {
			if (uncoveredCount > 0 && emailCreditCost <= 0) {
				return 'Kuota email habis dan benefit ini tidak dapat dilanjutkan dengan kredit.';
			}
			return `Kredit kurang: butuh ${formatNumber(creditsRequired)} kredit, saldo ${formatNumber(creditBalance)}.`;
		}
		return null;
	});

	function isEmail(value: string): boolean {
		return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
	}

	function errorText(error: unknown, fallback: string): string {
		return error instanceof Error ? error.message : fallback;
	}

	function payloadNumber(error: ApiError, key: string): number | null {
		const payload =
			typeof error.payload === 'object' && error.payload !== null
				? (error.payload as Record<string, unknown>)
				: null;
		const value = payload?.[key];
		return typeof value === 'number' && Number.isFinite(value) && value > 0
			? value
			: null;
	}

	function waitLabel(seconds: number): string {
		if (seconds < 60) return `${Math.ceil(seconds)} detik`;
		const minutes = Math.ceil(seconds / 60);
		if (minutes < 60) return `${minutes} menit`;
		return `${Math.ceil(minutes / 60)} jam`;
	}

	function previewErrorMessage(error: unknown, fallback: string): string {
		if (!(error instanceof ApiError)) return errorText(error, fallback);
		if (error.code === 'DRAFT_RATE_LIMITED') {
			const retryAfter = payloadNumber(error, 'retryAfterSeconds');
			return `${error.message}${retryAfter ? ` Coba lagi dalam ${waitLabel(retryAfter)}.` : ' Silakan coba lagi nanti.'}`;
		}
		if (error.code === 'RATE_LIMIT_UNAVAILABLE') {
			return `${error.message} Coba lagi beberapa saat lagi.`;
		}
		if (error.code === 'NEGATIVE_BENEFIT_QUOTA') {
			return 'Konfigurasi kuota paket tidak valid. Hubungi admin sebelum membuat draft.';
		}
		return error.message || fallback;
	}

	function showToast(message: string, type: Toast['type'] = 'success') {
		toast = { message, type };
		if (toastTimer) clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = null), 5000);
	}

	function clearDraftStorage() {
		if (typeof sessionStorage !== 'undefined') {
			sessionStorage.removeItem(DRAFT_STORAGE_KEY);
		}
	}

	function restoreDraft(): boolean {
		if (typeof sessionStorage === 'undefined') return false;
		const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
		if (!raw) return false;
		try {
			const saved = JSON.parse(raw) as PersistedAutoApplyDraft;
			if (saved.version !== 1 || !saved.previewOpen) {
				clearDraftStorage();
				return false;
			}
			selectedCvId = saved.selectedCvId || selectedCvId;
			selectedPsychotestId = saved.selectedPsychotestId || selectedPsychotestId;
			jobOptions = Array.isArray(saved.jobOptions) ? saved.jobOptions : [];
			previews = Object.fromEntries(
				Object.entries(saved.previews ?? {}).map(([key, preview]) => [
					key,
					{ ...preview, loading: false }
				])
			);
			consentQueue = (saved.consentQueue ?? []).filter(
				(key) => previews[key]?.consentRequired
			);
			previewOpen = true;
			return true;
		} catch {
			clearDraftStorage();
			return false;
		}
	}

	async function connectGmailForDraft() {
		if (gmailConnecting) return;
		gmailConnecting = true;
		gmailReconnectError = null;
		try {
			const response = await getGmailConnectUrlApi();
			if (typeof sessionStorage !== 'undefined') {
				sessionStorage.setItem(GMAIL_RESUME_KEY, '1');
			}
			trackGmailConnect('started', 'auto_apply');
			window.location.assign(response.authUrl);
		} catch (error) {
			gmailReconnectError = errorText(error, 'Koneksi Gmail belum dapat dibuka.');
			gmailConnecting = false;
		}
	}

	$effect(() => {
		if (typeof sessionStorage === 'undefined' || !hasPersistableDraft) return;
		const payload: PersistedAutoApplyDraft = {
			version: 1,
			savedAt: new Date().toISOString(),
			selectedCvId,
			selectedPsychotestId,
			jobOptions,
			previews,
			previewOpen,
			consentQueue
		};
		try {
			sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
		} catch {
			// Draft persistence is best-effort; keep the in-memory draft usable.
		}
	});

	$effect(() => {
		if (gmailConnected === true) gmailReconnectOpen = false;
	});

	// Extracted jobs the user added must survive a mobile tab reload too, even
	// before any email draft exists.
	let manualJobsRestored = false;
	$effect(() => {
		const manual = jobOptions.filter((option) => option.source === 'manual');
		if (!manualJobsRestored || typeof sessionStorage === 'undefined') return;
		try {
			if (manual.length === 0) sessionStorage.removeItem(MANUAL_JOBS_KEY);
			else sessionStorage.setItem(MANUAL_JOBS_KEY, JSON.stringify($state.snapshot(manual)));
		} catch {
			// Best-effort persistence.
		}
	});

	function restoreManualJobs() {
		if (typeof sessionStorage === 'undefined') return;
		try {
			const raw = sessionStorage.getItem(MANUAL_JOBS_KEY);
			const saved = raw ? (JSON.parse(raw) as AutoApplyJobOption[]) : [];
			const known = new Set(jobOptions.map((option) => option.key));
			const missing = Array.isArray(saved)
				? saved.filter((option) => option?.source === 'manual' && !known.has(option.key))
				: [];
			if (missing.length > 0) jobOptions = [...missing, ...jobOptions];
		} catch {
			sessionStorage.removeItem(MANUAL_JOBS_KEY);
		}
	}

	async function loadGmailStatus() {
		gmailLoading = true;
		gmailError = null;
		try {
			const status = await getGmailStatusApi();
			gmailConnected = status.connected;
		} catch (error) {
			gmailConnected = null;
			gmailError = errorText(error, 'Status Gmail belum dapat dimuat.');
		} finally {
			gmailLoading = false;
		}
	}

	async function loadCvs() {
		loadingCvs = true;
		cvError = null;
		try {
			cvs = await listCvsApi();
			const current = cvs.find((cv) => cv.id === selectedCvId);
			const primary = cvs.find((cv) => cv.isPrimary);
			selectedCvId = current?.id ?? primary?.id ?? cvs[0]?.id ?? '';
			if (selectedCvId !== uploadedCvId) {
				clearCvPreview();
			}
		} catch (error) {
			cvError = errorText(error, 'Daftar CV belum dapat dimuat.');
		} finally {
			loadingCvs = false;
		}
	}

	function clearCvPreview() {
		if (cvPreviewUrl) URL.revokeObjectURL(cvPreviewUrl);
		cvPreviewUrl = null;
	}

	function selectCv(id: string) {
		selectedCvId = id;
		if (id !== uploadedCvId) clearCvPreview();
	}

	async function uploadCv(file: File) {
		cvError = null;
		if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
			cvError = 'CV harus berupa PDF.';
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			cvError = 'Ukuran CV maksimal 5 MB.';
			return;
		}
		uploadingCv = true;
		try {
			const uploaded = await uploadCvApi(file, true);
			uploadedCvId = uploaded.id;
			selectedCvId = uploaded.id;
			clearCvPreview();
			cvPreviewUrl = URL.createObjectURL(file);
			await loadCvs();
			showToast('CV berhasil diunggah dan dijadikan CV utama.');
		} catch (error) {
			cvError = errorText(error, 'CV belum dapat diunggah.');
		} finally {
			uploadingCv = false;
		}
	}

	async function previewCv() {
		if (!selectedCvId) {
			showToast('Pilih CV utama terlebih dahulu.', 'info');
			return;
		}
		const popup = window.open('', '_blank');
		try {
			let url = cvPreviewUrl;
			if (!url) {
				const blob = await downloadCvApi(selectedCvId);
				url = URL.createObjectURL(blob);
				setTimeout(() => URL.revokeObjectURL(url as string), 60_000);
			}
			if (popup) popup.location.href = url;
			else window.open(url, '_blank', 'noopener,noreferrer');
		} catch (error) {
			popup?.close();
			cvError = errorText(error, 'CV belum dapat dibuka.');
		}
	}

	async function loadPsychotestSessions() {
		loadingPsychotest = true;
		psychotestError = null;
		try {
			const response = await getSessionsApi();
			psychotestSessions = (response.items ?? []).filter(
				(session) => session.status === 'COMPLETED' && session.certificateAvailable
			);
			if (!psychotestSessions.some((session) => session.sessionId === selectedPsychotestId)) {
				selectedPsychotestId = '';
			}
		} catch (error) {
			psychotestError = errorText(error, 'Sertifikat psikotes belum dapat dimuat.');
		} finally {
			loadingPsychotest = false;
		}
	}

	async function previewPsychotest() {
		if (!selectedPsychotestId) return;
		const popup = window.open('', '_blank');
		try {
			const blob = await downloadCertificateApi(selectedPsychotestId);
			const url = URL.createObjectURL(blob);
			if (popup) {
				popup.location.href = url;
			} else {
				window.open(url, '_blank', 'noopener,noreferrer');
			}
			setTimeout(() => URL.revokeObjectURL(url), 60_000);
		} catch (error) {
			popup?.close();
			psychotestError = errorText(error, 'Sertifikat belum dapat dibuka.');
		}
	}

	async function loadBookmarks() {
		loadingBookmarks = true;
		bookmarkError = null;
		try {
			const response = await listJobsApi({ bookmarked: true, page: 1, limit: 100 });
			const existing = new Map(jobOptions.map((option) => [option.key, option]));
			const bookmarks = response.items.map((job) => {
				const next = bookmarkToAutoApplyOption(job);
				const previous = existing.get(next.key);
				if (!previous) return next;
				const email = previous.recipientEmail || next.recipientEmail;
				return {
					...next,
					recipientEmail: email,
					needsEmail: !isEmail(email),
					selected: previous.selected
				};
			});
			jobOptions = [...bookmarks, ...jobOptions.filter((option) => option.source === 'manual')];
		} catch (error) {
			bookmarkError = errorText(error, 'Daftar bookmark belum dapat dimuat.');
		} finally {
			loadingBookmarks = false;
		}
	}

	async function loadBenefits() {
		benefitsLoading = true;
		benefitsError = null;
		try {
			benefits = await getMyBenefitsApi();
			if (typeof window !== 'undefined') {
				window.dispatchEvent(
					new CustomEvent('benefits:updated', {
						detail: { creditBalance: benefits.creditBalance }
					})
				);
			}
		} catch (error) {
			benefitsError = errorText(error, 'Kuota email belum dapat dimuat.');
		} finally {
			benefitsLoading = false;
		}
	}

	function toggleOption(key: string) {
		jobOptions = jobOptions.map((option) =>
			option.key === key ? { ...option, selected: !option.selected } : option
		);
	}

	function updateEmail(key: string, value: string) {
		jobOptions = jobOptions.map((option) =>
			option.key === key
				? { ...option, recipientEmail: value, needsEmail: !isEmail(value) }
				: option
		);
	}

	async function openDetail(option: AutoApplyJobOption) {
		detailOption = option;
		detailOpen = true;
		jobDetail = null;
		selectedScore = null;
		selectedScoreUsage = null;
		scoreMessage = null;
		detailError = null;
		loadingDetail = false;

		if (!option.jobId) return;

		loadingDetail = true;
		try {
			const data = await getJobApi(option.jobId);
			if (detailOption?.key !== option.key) return;
			jobDetail = data;
			selectedScore = data.matchScore;
		} catch (error) {
			if (detailOption?.key === option.key) {
				detailError = errorText(error, 'Detail lowongan belum dapat dimuat.');
			}
		} finally {
			if (detailOption?.key === option.key) loadingDetail = false;
		}
	}

	function closeDetail() {
		detailOpen = false;
		detailOption = null;
		jobDetail = null;
		selectedScore = null;
		selectedScoreUsage = null;
		scoreMessage = null;
		detailError = null;
	}

	async function scoreSelected() {
		const option = detailOption;
		if (!option?.jobId || scoringKey) return;

		scoringKey = option.key;
		detailError = null;
		scoreMessage = null;
		selectedScoreUsage = null;
		try {
			const result = await scoreJobApi(option.jobId);
			selectedScore = result;
			selectedScoreUsage = result.usage;
			scoreMessage = `Skor kecocokan ${result.score}/100 berhasil dihitung.`;
			jobOptions = jobOptions.map((item) =>
				item.key === option.key ? { ...item, matchScore: result.score } : item
			);
			if (jobDetail?.id === option.jobId) {
				const matchScore: JobMatchScore = {
					score: result.score,
					summary: result.summary,
					strengths: result.strengths,
					weaknesses: result.weaknesses,
					suggestions: result.suggestions,
					matchedSkills: result.matchedSkills,
					missingSkills: result.missingSkills,
					updatedAt: result.updatedAt
				};
				jobDetail = { ...jobDetail, matchScore };
			}
		} catch (error) {
			if (error instanceof ApiError) {
				if (
					error.code === 'BENEFIT_QUOTA_EXHAUSTED' ||
					error.code === 'JOB_SCORING_QUOTA_NOT_CONFIGURED'
				) {
					detailError = `${error.message}. Top-up kredit atau periksa kuota paketmu.`;
				} else {
					detailError = error.message;
				}
			} else {
				detailError = errorText(error, 'Skor kecocokan belum dapat dihitung.');
			}
		} finally {
			scoringKey = null;
		}
	}

	async function scoreJobOption(option: AutoApplyJobOption) {
		await openDetail(option);
		if (!detailOpen || detailOption?.key !== option.key) return;
		if (option.jobId) await scoreSelected();
	}

	function selectAll() {
		jobOptions = jobOptions.map((option) => ({ ...option, selected: true }));
	}

	function clearSelection() {
		jobOptions = jobOptions.map((option) => ({ ...option, selected: false }));
	}

	function addManualJob(job: AutoApplyJobOption) {
		jobOptions = [job, ...jobOptions];
		showToast('Loker berhasil ditambahkan ke daftar lamaran.');
	}

	function previewInput(option: AutoApplyJobOption, crossFieldConsent = false) {
		const manualFields = {
			jobTitle: option.jobTitle,
			companyName: option.companyName,
			description: option.description,
			subjectFormat: option.subjectFormat,
			applicationInstructions: option.applicationInstructions
		};
		const base = option.jobId
			? {
					jobId: option.jobId,
					...(option.source === 'manual' ? manualFields : {})
				}
			: manualFields;
		return {
			...base,
			...(selectedPsychotestId ? { psychotestSessionId: selectedPsychotestId } : {}),
			...(crossFieldConsent ? { crossFieldConsent: true } : {})
		};
	}

	function previewStateFromResponse(
		response: EmailPreviewResponse,
		consentAccepted = false
	): EmailDraftPreview {
		const suitability = response.suitability ?? null;
		const hasBody = Boolean(response.subject?.trim() && response.body?.trim());
		return {
			subject: response.subject ?? '',
			body: response.body ?? '',
			loading: false,
			error: null,
			consentRequired:
				!hasBody &&
				(Boolean(response.consentRequired) || Boolean(suitability?.requiresConsent)),
			blocked: Boolean(suitability?.blocked),
			suitability,
			crossFieldConsent:
				consentAccepted || Boolean(suitability?.crossFieldAccepted),
			draftId: response.draftId ?? null,
			cached: Boolean(response.cached),
			expiresAt: response.expiresAt ?? null
		};
	}

	function previewLoadingState(previous?: EmailDraftPreview): EmailDraftPreview {
		return {
			subject: previous?.subject ?? '',
			body: previous?.body ?? '',
			loading: true,
			error: null,
			consentRequired: false,
			blocked: false,
			suitability: previous?.suitability ?? null,
			crossFieldConsent: previous?.crossFieldConsent,
			draftId: null,
			cached: false,
			expiresAt: null
		};
	}

	async function loadPreviews(optionsToLoad: AutoApplyJobOption[]) {
		const consentKeys: string[] = [];
		await Promise.all(
			optionsToLoad.map(async (option) => {
				const previous = previews[option.key];
				previews = { ...previews, [option.key]: previewLoadingState(previous) };
				try {
					const response = await previewEmailApi(
						previewInput(option, Boolean(previous?.crossFieldConsent))
					);
					const next = previewStateFromResponse(
						response,
						Boolean(previous?.crossFieldConsent)
					);
					previews = { ...previews, [option.key]: next };
					if (next.consentRequired) consentKeys.push(option.key);
				} catch (error) {
					previews = {
						...previews,
						[option.key]: {
							...(previous ?? { subject: '', body: '', loading: false, error: null }),
							loading: false,
							error: previewErrorMessage(error, 'Draft email belum dapat dibuat.'),
							draftId: null,
							cached: false,
							expiresAt: null
						}
					};
				}
			})
		);
		if (previewOpen) consentQueue = [...new Set(consentKeys)];
	}

	function requestConsent(key: string) {
		if (!previews[key]?.consentRequired) return;
		consentError = null;
		consentQueue = [key, ...consentQueue.filter((item) => item !== key)];
	}

	async function approveConsent() {
		const key = consentQueue[0];
		if (!key || consentLoading) return;
		const option = jobOptions.find((item) => item.key === key);
		if (!option) {
			consentQueue = consentQueue.slice(1);
			return;
		}

		consentLoading = true;
		consentError = null;
		try {
			const response = await previewEmailApi(previewInput(option, true));
			const next = previewStateFromResponse(response, true);
			previews = { ...previews, [key]: next };
			if (next.consentRequired) {
				consentError =
					'Backend masih meminta persetujuan. Periksa kembali detail lowongan sebelum mencoba lagi.';
			} else {
				consentQueue = consentQueue.slice(1);
			}
		} catch (error) {
			consentError = previewErrorMessage(error, 'Draft lintas bidang belum dapat dibuat.');
		} finally {
			consentLoading = false;
		}
	}

	function declineConsent() {
		if (consentLoading) return;
		consentQueue = consentQueue.slice(1);
		consentError = null;
	}

	function closePreview() {
		if (preparing || consentLoading) return;
		clearDraftStorage();
		previewOpen = false;
		consentQueue = [];
		consentError = null;
		matchError = null;
		gmailReconnectOpen = false;
	}

	function removeBlockedOption(key: string) {
		const option = jobOptions.find((item) => item.key === key);
		if (!option || !previews[key]?.blocked) return;

		const remainingOptions = jobOptions.map((item) =>
			item.key === key ? { ...item, selected: false } : item
		);
		jobOptions = remainingOptions;

		const nextPreviews = { ...previews };
		delete nextPreviews[key];
		previews = nextPreviews;
		consentQueue = consentQueue.filter((item) => item !== key);
		showToast(
			`${option.jobTitle} dikeluarkan dari daftar lamaran. Kamu bisa melanjutkan loker lain.`,
			'info'
		);

		if (!remainingOptions.some((item) => item.selected)) closePreview();
	}

	async function openPreview() {
		if (!canPrepare) {
			showToast(blockedReason ?? 'Lengkapi persiapan terlebih dahulu.', 'info');
			return;
		}
		previewOpen = true;
		consentQueue = [];
		consentError = null;
		matchError = null;
		previews = {};
		await loadPreviews(selectedOptions);
	}

	function updatePreview(key: string, field: 'subject' | 'body', value: string) {
		const current = previews[key];
		if (!current) return;
		previews = { ...previews, [key]: { ...current, [field]: value } };
	}

	function roleMatchErrorFrom(error: unknown): RoleMatchErrorPayload | null {
		if (!(error instanceof ApiError)) return null;
		if (error.code !== 'ROLE_MISMATCH' && error.code !== 'CROSS_FIELD_CONSENT_REQUIRED') {
			return null;
		}
		const payload =
			typeof error.payload === 'object' && error.payload !== null
				? (error.payload as Record<string, unknown>)
				: {};
		return {
			statusCode: error.status,
			code: error.code,
			message:
				typeof payload.message === 'string' ? payload.message : error.message,
			items: Array.isArray(payload.items) ? (payload.items as RoleMatchErrorPayload['items']) : []
		};
	}

	async function approvePrepareConsent() {
		if (!matchError || matchError.code !== 'CROSS_FIELD_CONSENT_REQUIRED' || matchErrorApproving) {
			return;
		}

		previews = Object.fromEntries(
			Object.entries(previews).map(([key, preview]) => [
				key,
				{ ...preview, crossFieldConsent: true }
			])
		);
		matchError = null;
		matchErrorApproving = true;
		try {
			// User sudah menyetujui peringatan lintas bidang untuk batch ini.
			// Kirim consent untuk semua item terpilih; backend hanya memakainya
			// pada item yang memang lintas bidang.
			await sendApplications(true);
		} finally {
			matchErrorApproving = false;
		}
	}

	async function sendApplications(consentAll = false) {
		if (!canPrepare || preparing) return;
		preparing = true;
		matchError = null;
		try {
			const response = await prepareAutoApplyApi({
				cvFileId: selectedCvId,
				...(selectedPsychotestId ? { psychotestSessionId: selectedPsychotestId } : {}),
				items: selectedOptions.map((option) => {
					const draft = previews[option.key];
					const crossFieldConsent = consentAll || Boolean(draft?.crossFieldConsent);
					return {
						...(option.jobId
							? {
									jobId: option.jobId,
									...(option.source === 'manual'
										? {
												jobTitle: option.jobTitle,
												companyName: option.companyName,
												description: option.description,
												subjectFormat: option.subjectFormat,
												applicationInstructions: option.applicationInstructions
											}
										: {})
								}
							: {
									jobTitle: option.jobTitle,
									companyName: option.companyName,
									description: option.description,
									subjectFormat: option.subjectFormat,
									applicationInstructions: option.applicationInstructions
								}),
						recipientEmail: option.recipientEmail.trim().toLowerCase(),
						...(draft?.draftId ? { draftId: draft.draftId } : {}),
						...(draft?.subject.trim() ? { emailSubject: draft.subject.trim() } : {}),
						...(draft?.body.trim() ? { emailBody: draft.body.trim() } : {}),
						...(crossFieldConsent ? { crossFieldConsent: true } : {})
					};
				})
			});

			clearDraftStorage();
			previewOpen = false;
			consentQueue = [];
			activeTab = 'history';
			applicationsPage = 1;
			clearSelection();
			await loadApplications(1);
			const queued = response.queued ?? response.items.filter((item) => item.status === 'PENDING').length;
			const failed = response.items.filter((item) => item.status === 'FAILED').length;
			trackFeatureUsed('auto_apply_email', {
				queued_count: queued,
				failed_count: failed
			});
			showToast(
				failed > 0
					? `${queued} lamaran masuk antrean, ${failed} gagal dimasukkan. Periksa riwayat.`
					: `Lamaran sedang dikirim di background oleh worker. ${queued} lamaran masuk antrean.`,
				failed > 0 ? 'info' : 'success'
			);
			void loadBenefits();
		} catch (error) {
			if (
				error instanceof ApiError &&
				typeof error.code === 'string' &&
				error.code.startsWith('DRAFT_')
			) {
				if (error.code === 'DRAFT_STALE' || error.code === 'DRAFT_EXPIRED') {
					await loadPreviews(selectedOptions);
					const failed = selectedOptions.filter((option) => previews[option.key]?.error).length;
					showToast(
						failed > 0
							? `Draft lama tidak valid dan ${failed} draft gagal dimuat ulang. Periksa pesan di review sebelum mengirim.`
							: 'Draft lama sudah tidak valid. Draft baru telah dimuat; periksa kembali sebelum mengirim.',
						failed > 0 ? 'error' : 'info'
					);
				} else {
					showToast(error.message, 'error');
				}
			} else {
				const roleError = roleMatchErrorFrom(error);
				if (roleError) {
					if (
						consentAll &&
						roleError.code === 'CROSS_FIELD_CONSENT_REQUIRED'
					) {
						showToast(
							'Persetujuan sudah dikirim, tetapi backend masih meminta persetujuan. Tutup lalu buka ulang draft untuk mencoba lagi.',
							'error'
						);
					} else {
						matchError = roleError;
					}
				} else if (error instanceof ApiError && error.code === 'BENEFIT_QUOTA_EXHAUSTED') {
					showToast(`${error.message} Top-up kredit terlebih dahulu.`, 'error');
				} else {
					showToast(errorText(error, 'Lamaran belum dapat dikirim.'), 'error');
				}
			}
		} finally {
			preparing = false;
		}
	}

	async function loadApplications(page = 1) {
		applicationsLoading = true;
		applicationsError = null;
		try {
			applications = await listAutoApplyApplicationsApi(page, 20);
			applicationsPage = applications.meta.page;
		} catch (error) {
			applicationsError = errorText(error, 'Riwayat lamaran belum dapat dimuat.');
		} finally {
			applicationsLoading = false;
		}
	}

	async function updateApplicationStatus(id: string, status: 'READ' | 'REPLIED') {
		if (updatingApplicationId) return;
		updatingApplicationId = id;
		try {
			const updated = await updateAutoApplyApplicationStatusApi(id, status);
			if (applications) {
				applications = {
					...applications,
					items: applications.items.map((item) =>
						item.id === id ? { ...item, ...updated } : item
					)
				};
			}
			showToast(
				status === 'REPLIED'
					? 'Lamaran ditandai sudah dibalas.'
					: 'Lamaran ditandai sudah dibaca.',
				'success'
			);
		} catch (error) {
			showToast(errorText(error, 'Status lamaran belum dapat diperbarui.'), 'error');
		} finally {
			updatingApplicationId = null;
		}
	}

	function switchTab(tab: Tab) {
		activeTab = tab;
		if (tab === 'history') void loadApplications(applicationsPage);
	}

	function previewCountLabel(): string {
		if (!emailBenefit) return 'Email benefit belum aktif';
		if (uncoveredCount === 0) return 'Tertutup kuota';
		if (emailCreditCost <= 0) return 'Kuota habis';
		return `${formatNumber(creditsRequired)} kredit`;
	}

	onMount(() => {
		const params = new URLSearchParams(window.location.search);
		if (params.get('tab') === 'history') activeTab = 'history';
		if (restoreDraft()) activeTab = 'prepare';
		restoreManualJobs();
		manualJobsRestored = true;
		if (loadExtractState()) {
			activeTab = 'prepare';
			extractOpen = true;
		}

		void Promise.all([
			loadGmailStatus(),
			loadCvs(),
			loadPsychotestSessions(),
			loadBookmarks(),
			loadBenefits()
		]);
		if (activeTab === 'history') void loadApplications(1);

		const focusHandler = () => void loadGmailStatus();
		window.addEventListener('focus', focusHandler);

		const poll = setInterval(() => {
			if (activeTab === 'history' && !applicationsLoading) {
				void loadApplications(applicationsPage);
			}
		}, 7000);

		return () => {
			window.removeEventListener('focus', focusHandler);
			clearInterval(poll);
		};
	});

	onDestroy(() => {
		if (toastTimer) clearTimeout(toastTimer);
		clearCvPreview();
	});
</script>

<svelte:head>
	<title>Auto-Apply | Quly</title>
	<meta
		name="description"
		content="Siapkan CV, pilih lowongan, tinjau email AI, dan kirim lamaran otomatis lewat Gmail."
	/>
</svelte:head>

<div class="space-y-6">
	<section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
		<div>
			<p class="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
				<Sparkles size={14} /> Auto-Apply
			</p>
			<h1 class="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
				Kirim lamaran tanpa ribet
			</h1>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
				Siapkan dokumen, pilih lowongan, tinjau email buatan AI, lalu biarkan worker mengirimkannya lewat Gmail-mu.
			</p>
		</div>
		<div class="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
			<button
				type="button"
				onclick={() => switchTab('prepare')}
				class="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition {activeTab === 'prepare' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}"
			>
				<FileText size={14} /> Persiapan
			</button>
			<button
				type="button"
				onclick={() => switchTab('history')}
				class="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition {activeTab === 'history' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}"
			>
				<Clock3 size={14} /> Status Lamaran
			</button>
		</div>
	</section>

	{#if activeTab === 'prepare'}
		{#if gmailConnected === true}
			<div class="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
				<span class="flex size-9 items-center justify-center rounded-xl border border-white bg-white shadow-sm"><GmailIcon size={22} /></span>
				<div class="min-w-0">
					<p class="text-xs font-bold text-emerald-900">Gmail terhubung</p>
					<p class="text-[10px] text-emerald-700/80">Pengiriman lamaran otomatis siap digunakan.</p>
				</div>
				<a href="/dashboard/integrations" class="ml-auto text-[11px] font-semibold text-emerald-800 underline">Kelola koneksi</a>
			</div>
		{:else if gmailConnected === false}
			<div class="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3">
				<span class="flex size-9 items-center justify-center rounded-xl border border-white bg-white shadow-sm"><GmailIcon size={22} /></span>
				<div class="min-w-0">
					<p class="text-xs font-bold text-amber-900">Gmail belum terhubung</p>
					<p class="text-[10px] text-amber-700/80">Hubungkan Gmail di menu Integrasi sebelum mengirim lamaran.</p>
				</div>
				<a href="/dashboard/integrations" class="ml-auto inline-flex h-8 items-center rounded-lg bg-amber-800 px-3 text-[11px] font-semibold text-white hover:bg-amber-900">Buka Integrasi</a>
			</div>
		{:else if !gmailLoading}
			<div class="flex flex-wrap items-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-700" role="alert">
				<AlertTriangle size={15} />
				<span>{gmailError ?? 'Status Gmail belum dapat dimuat.'}</span>
				<button type="button" onclick={() => void loadGmailStatus()} class="ml-auto font-semibold underline">Coba lagi</button>
			</div>
		{/if}

		<DocumentSetup
			{cvs}
			{selectedCvId}
			{loadingCvs}
			{uploadingCv}
			{cvError}
			{psychotestSessions}
			{selectedPsychotestId}
			{loadingPsychotest}
			{psychotestError}
			onupload={(file) => void uploadCv(file)}
			onselectcv={selectCv}
			onselectpsychotest={(id) => (selectedPsychotestId = id)}
			onpreviewcv={() => void previewCv()}
			onpreviewpsychotest={() => void previewPsychotest()}
		/>

		{#if bookmarkError}
			<div class="flex items-start justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-800" role="alert">
				<span>{bookmarkError}</span>
				<button type="button" onclick={() => void loadBookmarks()} class="shrink-0 font-semibold underline">Muat ulang</button>
			</div>
		{/if}
		{#if benefitsError}
			<div class="flex items-start justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-800" role="alert">
				<span>{benefitsError}</span>
				<button type="button" onclick={() => void loadBenefits()} class="shrink-0 font-semibold underline">Muat ulang</button>
			</div>
		{/if}

		{#if loadingBookmarks && jobOptions.length === 0}
			<div class="rounded-2xl border border-slate-200 bg-white p-8 text-center">
				<div class="mx-auto flex items-center justify-center gap-2 text-xs text-slate-500"><Spinner label="Memuat loker" /> Memuat loker bookmark...</div>
			</div>
		{/if}

		<JobChecklist
			options={jobOptions}
			{selectedCount}
			{creditBalance}
			{emailBenefit}
			{quotaRemaining}
			{uncoveredCount}
			{creditsRequired}
			{scoringKey}
			onToggle={toggleOption}
			onEmailChange={updateEmail}
			ondetail={openDetail}
			onscore={scoreJobOption}
			onselectall={selectAll}
			onclear={clearSelection}
			onextract={() => (extractOpen = true)}
		/>

		<section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
			<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div class="flex items-start gap-3">
					<span class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
						<Send size={20} />
					</span>
					<div>
						<h2 class="text-base font-bold tracking-tight text-slate-950">Siap mengirim?</h2>
						<p class="mt-1 text-xs leading-5 text-slate-500">
							{selectedCount > 0
								? `${formatNumber(selectedCount)} loker dipilih · ${previewCountLabel()}`
								: 'Centang loker pada daftar di atas untuk mulai.'}
						</p>
						{#if benefits}
							<p class="mt-1 text-[10px] text-slate-400">
								Saldo {formatNumber(creditBalance)} kredit
								{#if emailBenefit && !isUnlimitedQuota(emailBenefit.limit)}
									· kuota email tersisa {formatNumber(Math.max(emailBenefit.remaining, 0))}
								{/if}
							</p>
						{/if}
					</div>
				</div>
				<div class="flex flex-col items-stretch gap-2 sm:items-end">
					<button
						type="button"
						onclick={() => void openPreview()}
						disabled={!canPrepare}
						class="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
					>
						<Sparkles size={16} /> Tinjau Email & Kirim Lamaran
					</button>
					{#if blockedReason}
						<p class="flex flex-wrap items-center justify-end gap-1 text-[10px] text-amber-700">
							<AlertTriangle size={12} /> {blockedReason}
							{#if hasBenefit && !canAfford && emailCreditCost > 0}
								<a href="/billing#kredit-kilat" class="font-semibold underline">Top-up kredit</a>
							{/if}
						</p>
					{:else}
						<p class="text-[10px] text-emerald-600"><CheckCircle2 size={12} class="mr-1 inline" /> Semua persiapan lengkap</p>
					{/if}
				</div>
			</div>
			{#if selectedCount > 0}
				<div class="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-indigo-50/60 px-3 py-2.5 text-[11px] text-indigo-700">
					<Coins size={14} />
					<span>Total terpilih: <strong>{formatNumber(selectedCount)} loker</strong></span>
					<span>·</span>
					{#if creditsRequired > 0}
						<span>perlu {formatNumber(creditsRequired)} kredit</span>
					{:else if uncoveredCount > 0}
						<span>kuota habis</span>
					{:else}
						<span>tercakup benefit</span>
					{/if}
				</div>
			{/if}
		</section>
	{:else}
		<ApplicationHistory
			response={applications}
			loading={applicationsLoading}
			error={applicationsError}
			updatingId={updatingApplicationId}
			onrefresh={() => void loadApplications(applicationsPage)}
			onpage={(page) => void loadApplications(page)}
			onstatus={(id, status) => void updateApplicationStatus(id, status)}
		/>
	{/if}
</div>

<ExtractJobModal
	open={extractOpen}
	benefit={benefits?.benefits.find((benefit) => benefit.code === 'EXTERNAL_JOB_EXTRACTION') ?? null}
	creditBalance={benefits?.creditBalance ?? 0}
	onclose={() => (extractOpen = false)}
	onadded={addManualJob}
	onusage={() => void loadBenefits()}
/>

<AutoApplyJobDetailModal
	open={detailOpen}
	option={detailOption}
	{jobDetail}
	{loadingDetail}
	scoring={scoringKey === detailOption?.key}
	score={selectedScore}
	scoreUsage={selectedScoreUsage}
	{scoreMessage}
	errorMessage={detailError}
	onclose={closeDetail}
	onscore={() => void scoreSelected()}
/>

<EmailPreviewDrawer
	open={previewOpen}
	options={selectedOptions}
	{previews}
	sending={preparing}
	totalCredits={creditsRequired}
	{creditBalance}
	gmailConnected={gmailConnected}
	onclose={closePreview}
	onupdate={updatePreview}
	onconsent={requestConsent}
	onremove={removeBlockedOption}
	onreconnect={() => (gmailReconnectOpen = true)}
	onsend={() => void sendApplications()}
/>

<GmailReconnectModal
	open={gmailReconnectOpen}
	connecting={gmailConnecting}
	error={gmailReconnectError}
	onconnect={() => void connectGmailForDraft()}
	onclose={() => {
		gmailReconnectOpen = false;
		gmailReconnectError = null;
	}}
/>

<RoleMatchConsentModal
	open={previewOpen && Boolean(consentKey)}
	option={consentOption}
	preview={consentPreview}
	loading={consentLoading}
	error={consentError}
	onapprove={() => void approveConsent()}
	ondecline={declineConsent}
/>

<RoleMatchErrorModal
	open={Boolean(matchError)}
	payload={matchError}
	approving={matchErrorApproving}
	onclose={() => (matchError = null)}
	onapprove={() => void approvePrepareConsent()}
/>

{#if toast}
	<div class="fixed bottom-5 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 sm:left-auto sm:right-5 sm:translate-x-0">
		<div class="flex items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-xl {toast.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : toast.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-indigo-200 bg-indigo-50 text-indigo-800'}" role={toast.type === 'error' ? 'alert' : 'status'}>
			{#if toast.type === 'success'}<CheckCircle2 size={17} class="mt-0.5 shrink-0" />{:else if toast.type === 'error'}<AlertTriangle size={17} class="mt-0.5 shrink-0" />{:else}<RefreshCw size={17} class="mt-0.5 shrink-0" />{/if}
			<span class="flex-1 leading-5">{toast.message}</span>
			<button type="button" onclick={() => (toast = null)} class="shrink-0 rounded p-0.5 hover:bg-black/5" aria-label="Tutup notifikasi"><X size={14} /></button>
		</div>
	</div>
{/if}
