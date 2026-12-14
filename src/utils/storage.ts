import type { Quiz, QuizAttempt } from "../types/quiz";

const QUIZZES_KEY = "ai_quiz_gen_quizzes_v1";
const ATTEMPTS_KEY = "ai_quiz_gen_attempts_v1";
const ACTIVE_QUIZ_ID_KEY = "ai_quiz_gen_active_id_v1";

export function loadQuizzes(): Quiz[] {
  try {
    const raw = localStorage.getItem(QUIZZES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Quiz[]) : [];
  } catch {
    return [];
  }
}

export function saveQuizzes(quizzes: Quiz[]): void {
  try {
    localStorage.setItem(QUIZZES_KEY, JSON.stringify(quizzes));
  } catch {
    // Ignore storage quota errors silently in fallback
  }
}

export function loadAttempts(): QuizAttempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuizAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveAttempts(attempts: QuizAttempt[]): void {
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveQuizId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_QUIZ_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveQuizId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_QUIZ_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_QUIZ_ID_KEY);
    }
  } catch {
    // Ignore
  }
}

export function formatThaiDateTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} วินาที`;
  return `${mins} นาที ${secs} วินาที`;
}
