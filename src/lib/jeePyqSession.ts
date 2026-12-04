import type { PyqChapterSummary } from "./jeePyqOffline";

export type PyqSessionMode = "practice" | "test";
export type PyqSessionLanguage = "english" | "hindi";

export interface PendingPyqSession {
  version: 1;
  chapter: PyqChapterSummary;
  questionIds: string[];
  questionIndex: number;
  mode: PyqSessionMode;
  language: PyqSessionLanguage;
  totalElapsedMs: number;
  currentQuestionElapsedMs: number;
  questionElapsedMs: Record<string, number>;
  answers: Record<string, string>;
  checkedIds: string[];
  checkedResults: Record<string, boolean | null>;
  savedAt: number;
}

const STORAGE_KEY = "revision-master:pending-pyq-session:v1";

export function readPendingPyqSession(): PendingPyqSession | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as PendingPyqSession;
    if (
      value?.version !== 1 ||
      !value.chapter ||
      !Array.isArray(value.questionIds) ||
      value.questionIds.length === 0 ||
      (value.mode !== "practice" && value.mode !== "test") ||
      (value.language !== "english" && value.language !== "hindi")
    ) return null;
    return value;
  } catch {
    return null;
  }
}

export function savePendingPyqSession(session: PendingPyqSession): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...session,
      savedAt: Date.now(),
    }));
  } catch (error) {
    console.warn("Could not save pending PYQ session:", error);
  }
}

export function clearPendingPyqSession(): void {
  try {
    if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage may be unavailable in restricted WebViews.
  }
}

export function formatPyqDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}
