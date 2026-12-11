// Série (streak) avec gels de série (§9).
import { addDays, daysBetween } from "./dates";

export type StreakState = {
  /** Jours où l'objectif est atteint. */
  goalDays: string[];
  /** Jours protégés par un gel. */
  frozenDays: string[];
  freezes: number;
  best: number;
};

/**
 * Consomme automatiquement les gels pour les jours manqués entre le dernier jour
 * réussi/gelé et hier. Si les gels ne suffisent pas, la série est perdue (on ne gèle rien).
 */
export function reconcile(s: StreakState, today: string): StreakState {
  const marked = [...s.goalDays, ...s.frozenDays].sort();
  const last = marked[marked.length - 1];
  if (!last) return s;
  const yesterday = addDays(today, -1);
  const missed = daysBetween(last, yesterday); // nb de jours manqués
  if (missed <= 0) return s;
  if (missed > s.freezes) return s;
  const frozen = [...s.frozenDays];
  for (let i = 1; i <= missed; i++) frozen.push(addDays(last, i));
  return { ...s, frozenDays: frozen, freezes: s.freezes - missed };
}

/** Longueur de la série actuelle. Aujourd'hui non fait ne casse pas la série. */
export function currentStreak(s: StreakState, today: string): number {
  const set = new Set([...s.goalDays, ...s.frozenDays]);
  const goals = new Set(s.goalDays);
  let day = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(day)) {
    if (goals.has(day)) n++;
    day = addDays(day, -1);
  }
  return n;
}

export function markGoal(s: StreakState, today: string): StreakState {
  if (s.goalDays.includes(today)) return s;
  const next = { ...s, goalDays: [...s.goalDays, today] };
  next.best = Math.max(next.best, currentStreak(next, today));
  return next;
}
