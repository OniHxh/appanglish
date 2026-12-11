// Répétition espacée : 5 boîtes de Leitner (§10).
import { addDays } from "./dates";

export const INTERVALS = [1, 2, 4, 8, 16]; // jours, boîtes 1..5

export type WordState = {
  box: number; // 1..5 ; 0 = jamais vu
  due: string; // date locale
  seen: number;
  wrong: number;
  lastSeen: string;
};

export function newWordState(today: string): WordState {
  return { box: 1, due: addDays(today, INTERVALS[0]), seen: 0, wrong: 0, lastSeen: today };
}

export function review(state: WordState | undefined, correct: boolean, today: string): WordState {
  const s = state ?? newWordState(today);
  const box = correct ? Math.min(5, s.box + 1) : 1;
  return {
    box,
    due: addDays(today, INTERVALS[box - 1]),
    seen: s.seen + 1,
    wrong: s.wrong + (correct ? 0 : 1),
    lastSeen: today,
  };
}

export function isDue(s: WordState, today: string): boolean {
  return s.due <= today;
}

/** Mots dus, les plus ratés d'abord. */
export function dueWords(words: Record<string, WordState>, today: string): string[] {
  return Object.entries(words)
    .filter(([, s]) => isDue(s, today))
    .sort((a, b) => b[1].wrong - a[1].wrong || a[1].box - b[1].box)
    .map(([id]) => id);
}

/** Maîtrise 0..5 pour l'écran « Mes mots ». */
export function mastery(s: WordState | undefined): number {
  if (!s) return 0;
  return s.box;
}
