import type { ExtractedJob } from "#lib/services/autoApplyApi.js";

/**
 * Mobile browsers often reload a backgrounded tab (e.g. after the user switches
 * to the gallery to double-check a poster). The extraction is already paid for,
 * so its results and the user's corrections are kept in sessionStorage until the
 * user adds or discards them.
 */
export const EXTRACT_STATE_KEY = "quly:auto-apply:extract:v1";
const maxAgeMs = 6 * 60 * 60 * 1000;

export interface PersistedExtractState {
  version: 1;
  savedAt: number;
  mode: "text" | "image";
  text: string;
  results: ExtractedJob[];
  resultIndex: number;
  invalidFiles: string[];
  usageMessage: string | null;
}

export function loadExtractState(): PersistedExtractState | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(EXTRACT_STATE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as PersistedExtractState;
    const fresh = saved.version === 1 && Date.now() - saved.savedAt < maxAgeMs;
    const hasWork =
      Array.isArray(saved.results) &&
      (saved.results.length > 0 || Boolean(saved.text?.trim()));
    if (!fresh || !hasWork) {
      clearExtractState();
      return null;
    }
    return saved;
  } catch {
    clearExtractState();
    return null;
  }
}

export function saveExtractState(
  state: Omit<PersistedExtractState, "version" | "savedAt">,
): void {
  if (typeof sessionStorage === "undefined") return;
  if (state.results.length === 0 && !state.text.trim()) {
    clearExtractState();
    return;
  }
  try {
    sessionStorage.setItem(
      EXTRACT_STATE_KEY,
      JSON.stringify({
        version: 1,
        savedAt: Date.now(),
        ...state,
      } satisfies PersistedExtractState),
    );
  } catch {
    // Best-effort: the in-memory state keeps working.
  }
}

export function clearExtractState(): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(EXTRACT_STATE_KEY);
}
