/**
 * GA4 integration for Quly.
 *
 * The Measurement ID is build-time configuration:
 *   PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
 *
 * In local development analytics is disabled unless:
 *   PUBLIC_GA_DEBUG=true
 *
 * We deliberately keep the public event API small and do not send account,
 * CV, job-description, email, phone, or token data to Google Analytics.
 */

type Gtag = (...args: unknown[]) => void;

declare global {
	interface Window {
		dataLayer?: unknown[];
		gtag?: Gtag;
	}
}

export interface AnalyticsItem {
	item_id?: string;
	item_name?: string;
	item_category?: string;
	item_category2?: string;
	item_variant?: string;
	price?: number;
	quantity?: number;
}

export interface SelectItemParams {
	item_list_id?: string;
	item_list_name?: string;
	item: AnalyticsItem;
}

export interface CheckoutParams {
	transaction_id?: string;
	value: number;
	currency?: string;
	coupon?: string;
	items: AnalyticsItem[];
}

export interface PurchaseParams extends CheckoutParams {
	transaction_id: string;
}

const measurementId = (import.meta.env.PUBLIC_GA_MEASUREMENT_ID ?? '').trim();
const debugEnabled = String(import.meta.env.PUBLIC_GA_DEBUG ?? '').toLowerCase() === 'true';
const validMeasurementId = /^G-[A-Z0-9]+$/i.test(measurementId);
const enabled = validMeasurementId && (!import.meta.env.DEV || debugEnabled);

const sensitiveQueryKeys = new Set([
	'email',
	'email_address',
	'phone',
	'phone_number',
	'password',
	'token',
	'accesstoken',
	'access_token',
	'refreshtoken',
	'refresh_token',
	'authorization',
	'code',
	'redirectto',
	'redirect_to'
]);

const blockedParamKeys = new Set([
	'email',
	'phone',
	'password',
	'fullname',
	'full_name',
	'token',
	'access_token',
	'refresh_token',
	'authorization',
	'cv',
	'resume',
	'job_description',
	'description',
	'application_destination'
]);

const purchaseMemory = new Set<string>();
let initialized = false;
let lastPageView = '';
let internalUser = false;

/** Internal (admin) areas are never tracked, so team activity stays out of GA. */
const excludedPathPrefixes = ['/superadmin', '/admin'];

function isExcludedPath(pathname: string): boolean {
	return excludedPathPrefixes.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);
}

/** True when nothing should be sent for the current user/page. */
function isSuppressed(pathname?: string): boolean {
	if (internalUser) return true;
	const path = pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '');
	return isExcludedPath(path);
}

/**
 * Mark the signed-in user as internal (ADMIN / SUPER_ADMIN) so none of their
 * activity is reported, even on public pages. Reset to false on logout.
 */
export function setAnalyticsInternalUser(value: boolean): void {
	internalUser = value;
}

function ensureGtag(): Gtag {
	if (typeof window === 'undefined') return () => undefined;
	window.dataLayer = window.dataLayer || [];
	if (!window.gtag) {
		// gtag.js only processes the `arguments` object, NOT a real array.
		// Pushing `[...args]` (rest params / arrow fn) makes GA silently drop
		// every command, so this must stay a regular function using `arguments`.
		window.gtag = function gtag() {
			// eslint-disable-next-line prefer-rest-params
			window.dataLayer?.push(arguments);
		} as Gtag;
	}
	return window.gtag;
}

function cleanString(value: string): string | null {
	const trimmed = value.trim();
	if (!trimmed) return null;
	// Avoid accidentally forwarding an email-like value in a free-form parameter.
	const scrubbed = trimmed.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[redacted]');
	return scrubbed.slice(0, 100);
}

function cleanItem(item: AnalyticsItem): AnalyticsItem | null {
	const cleaned: AnalyticsItem = {};
	for (const [key, value] of Object.entries(item)) {
		if (key === 'item_name' || key === 'item_id') {
			if (typeof value === 'string') {
				const text = cleanString(value);
				if (text) cleaned[key] = text;
			}
			continue;
		}
		if (key === 'item_category' || key === 'item_category2' || key === 'item_variant') {
			if (typeof value === 'string') {
				const text = cleanString(value);
				if (text) cleaned[key] = text;
			}
			continue;
		}
		if (key === 'price' || key === 'quantity') {
			if (typeof value === 'number' && Number.isFinite(value)) cleaned[key] = value;
		}
	}
	return cleaned.item_name || cleaned.item_id ? cleaned : null;
}

function cleanParams(params: Record<string, unknown>): Record<string, unknown> {
	const cleaned: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(params)) {
		if (blockedParamKeys.has(key.toLowerCase())) continue;
		if (key === 'items' && Array.isArray(value)) {
			const items = value
				.map((item) =>
					typeof item === 'object' && item !== null
						? cleanItem(item as AnalyticsItem)
						: null
				)
				.filter((item): item is AnalyticsItem => item !== null);
			if (items.length > 0) cleaned.items = items;
			continue;
		}
		if (typeof value === 'string') {
			const text = cleanString(value);
			if (text) cleaned[key] = text;
			continue;
		}
		if (typeof value === 'number' && Number.isFinite(value)) {
			cleaned[key] = value;
			continue;
		}
		if (typeof value === 'boolean') cleaned[key] = value;
	}
	return cleaned;
}

function sanitizedUrl(url: URL): { page_location: string; page_path: string } {
	const copy = new URL(url.toString());
	copy.hash = '';
	for (const key of [...copy.searchParams.keys()]) {
		if (sensitiveQueryKeys.has(key.toLowerCase())) copy.searchParams.delete(key);
	}
	// Public candidate profile uses a bearer-like token in the path.
	copy.pathname = copy.pathname.replace(
		/^\/candidate\/public\/[^/]+/,
		'/candidate/public/[token]'
	);
	return {
		page_location: copy.toString(),
		page_path: `${copy.pathname}${copy.search}`
	};
}

/** Load gtag.js once and configure a privacy-conscious GA4 stream. */
export function initAnalytics(): void {
	if (typeof window === 'undefined' || !enabled || initialized) return;
	initialized = true;

	try {
		const gtag = ensureGtag();
		gtag('js', new Date());
		gtag('config', measurementId, {
			send_page_view: false,
			allow_google_signals: false,
			allow_ad_personalization_signals: false,
			...(debugEnabled ? { debug_mode: true } : {})
		});

		if (document.querySelector('script[data-quly-ga]')) return;
		const script = document.createElement('script');
		script.async = true;
		script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
		script.dataset.qulyGa = 'true';
		document.head.appendChild(script);
	} catch {
		// Analytics is best-effort; never block the application.
	}
}

/** Track a SPA page view once per URL/path change. */
export function trackPageView(url?: URL | string): void {
	if (typeof window === 'undefined' || !enabled) return;
	try {
		initAnalytics();
		const current = new URL(url ? url.toString() : window.location.href, window.location.origin);
		if (isSuppressed(current.pathname)) return;
		const page = sanitizedUrl(current);
		if (page.page_path === lastPageView) return;
		lastPageView = page.page_path;

		const pageTitle =
			typeof document !== 'undefined' ? cleanString(document.title) : null;
		ensureGtag()('event', 'page_view', {
			...page,
			...(pageTitle ? { page_title: pageTitle } : {})
		});
	} catch {
		// Analytics is best-effort; never block navigation.
	}
}

/** Safe generic event helper. Never throws if gtag is blocked or unavailable. */
export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
	if (typeof window === 'undefined' || !enabled || isSuppressed()) return;
	try {
		initAnalytics();
		const safeParams = cleanParams(params);
		ensureGtag()('event', name, safeParams);
	} catch {
		// Analytics is best-effort; never break the calling action.
	}
}

export function trackCtaClick(input: {
	cta_name: string;
	cta_location: string;
	destination?: string;
}): void {
	trackEvent('cta_click', {
		cta_name: input.cta_name,
		cta_location: input.cta_location,
		destination: input.destination
	});
}

export function trackSignUp(method: 'email' | 'google' | string): void {
	trackEvent('sign_up', { method });
}

/** How recent `createdAt` must be for a Google sign-in to count as a new account. */
const NEW_ACCOUNT_WINDOW_MS = 10 * 60 * 1000;

/**
 * Google sign-in: report `sign_up` when the account was created moments ago
 * (based on the profile's `createdAt`), otherwise `login`. `sign_up` is sent at
 * most once per account in this browser. The user id is only used as a local
 * de-duplication key and is never sent to GA.
 */
export function trackGoogleAuth(user: { id?: unknown; createdAt?: unknown }): void {
	const createdAt =
		typeof user.createdAt === 'string' || typeof user.createdAt === 'number'
			? new Date(user.createdAt).getTime()
			: NaN;
	const age = Date.now() - createdAt;
	const isNewAccount = Number.isFinite(age) && age >= -60_000 && age <= NEW_ACCOUNT_WINDOW_MS;

	if (isNewAccount && typeof user.id === 'string' && user.id) {
		once(`signup:${user.id}`, () => trackSignUp('google'));
		return;
	}
	trackLogin('google');
}

export function trackLogin(method: 'email' | 'google' | string): void {
	trackEvent('login', { method });
}

export function trackSelectItem(input: SelectItemParams): void {
	trackEvent('select_item', {
		item_list_id: input.item_list_id,
		item_list_name: input.item_list_name,
		items: [input.item]
	});
}

export function trackBeginCheckout(input: CheckoutParams): void {
	trackEvent('begin_checkout', {
		transaction_id: input.transaction_id,
		value: input.value,
		currency: input.currency ?? 'IDR',
		coupon: input.coupon,
		items: input.items
	});
}

/**
 * Purchase is emitted only after the backend confirms status PAID.
 * `orderId` is used for de-duplication across refreshes and polling.
 */
export function trackPurchaseOnce(input: PurchaseParams): void {
	if (!input.transaction_id) return;
	if (purchaseMemory.has(input.transaction_id)) return;
	purchaseMemory.add(input.transaction_id);

	const storageKey = `quly:ga4:purchase:${input.transaction_id}`;
	try {
		if (typeof localStorage !== 'undefined' && localStorage.getItem(storageKey)) return;
		localStorage.setItem(storageKey, '1');
	} catch {
		// Storage can be unavailable in private mode; the in-memory guard still applies.
	}

	trackEvent('purchase', {
		transaction_id: input.transaction_id,
		value: input.value,
		currency: input.currency ?? 'IDR',
		items: input.items
	});
}

export function trackFeatureUsed(
	featureName:
		| 'job_recommendation'
		| 'job_extraction'
		| 'cv_generator'
		| 'auto_apply_email'
		| string,
	params: Record<string, unknown> = {}
): void {
	trackEvent('feature_used', {
		feature_name: featureName,
		...params
	});
}

/** Runs `fn` only once per key for this browser (localStorage, falls back to memory). */
const onceMemory = new Set<string>();
function once(key: string, fn: () => void): void {
	const storageKey = `quly:ga4:once:${key}`;
	if (onceMemory.has(storageKey)) return;
	onceMemory.add(storageKey);
	try {
		if (typeof localStorage !== 'undefined') {
			if (localStorage.getItem(storageKey)) return;
			localStorage.setItem(storageKey, '1');
		}
	} catch {
		// Storage unavailable; the in-memory guard still applies.
	}
	fn();
}

/**
 * Onboarding funnel. Steps:
 *   cv_uploaded   – CV parsed successfully (step 1 -> 2)
 *   cv_generated  – ATS CV generated (step 2 -> 3, onboarding complete)
 */
export function trackOnboardingStep(step: 'cv_uploaded' | 'cv_generated'): void {
	trackEvent('onboarding_step', {
		step_name: step,
		step_number: step === 'cv_uploaded' ? 1 : 2
	});
}

/** Gmail integration funnel: started (redirect to Google), connected, failed. */
export function trackGmailConnect(
	status: 'started' | 'connected' | 'failed',
	source: 'integrations' | 'auto_apply' = 'integrations'
): void {
	const name =
		status === 'started'
			? 'gmail_connect_start'
			: status === 'connected'
				? 'gmail_connected'
				: 'gmail_connect_failed';
	trackEvent(name, { source });
}

export function trackJobPreferencesSaved(params: {
	open_to_any_role: boolean;
	workplace_type_count: number;
	location_count: number;
	keyword_count: number;
	has_min_salary: boolean;
}): void {
	trackEvent('job_preferences_saved', params);
}

export function trackPsychotestStarted(): void {
	trackEvent('psychotest_start');
}

/** Reported once per session id, even if the result page is reopened. */
export function trackPsychotestCompleted(sessionId: string, totalPackages: number): void {
	if (!sessionId) return;
	once(`psychotest:${sessionId}`, () =>
		trackEvent('psychotest_complete', { total_packages: totalPackages })
	);
}

/**
 * A payment that did not end in PAID: popup closed / still pending, failed,
 * expired or cancelled. Reported once per order + status.
 */
export function trackPaymentNotCompletedOnce(input: {
	transaction_id: string;
	payment_status: string;
	return_mode: string;
	value: number;
	currency?: string;
	items: AnalyticsItem[];
}): void {
	if (!input.transaction_id) return;
	once(`payment:${input.transaction_id}:${input.payment_status}`, () =>
		trackEvent('payment_not_completed', {
			transaction_id: input.transaction_id,
			payment_status: input.payment_status,
			return_mode: input.return_mode,
			value: input.value,
			currency: input.currency ?? 'IDR',
			items: input.items
		})
	);
}
