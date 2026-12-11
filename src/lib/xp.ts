// XP et niveaux (§9). Passer du niveau n au niveau n+1 demande 50 × n XP.

export const XP = {
  lesson: 10,
  perfectBonus: 5,
  redoLesson: 5,
  practice: 5,
  unitTest: 20,
} as const;

/** XP total nécessaire pour atteindre le niveau n (niveau 1 = 0 XP). */
export function xpForLevel(level: number): number {
  // somme de 50 × k pour k = 1..level-1
  return (50 * (level - 1) * level) / 2;
}

export function levelFromXp(xp: number): number {
  let lvl = 1;
  while (xpForLevel(lvl + 1) <= xp) lvl++;
  return lvl;
}

export function levelProgress(xp: number): { level: number; into: number; needed: number } {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  return { level, into: xp - base, needed: xpForLevel(level + 1) - base };
}

/** Bonus de test d'unité selon le score (0..100). */
export function unitTestXp(score: number): number {
  return XP.unitTest + Math.max(0, Math.round((score - 70) / 3));
}

/** XP du journal hors appli : 1 XP / 5 min, plafonné à 15 XP par jour. */
export function journalXp(minutesToday: number, alreadyEarnedToday: number): number {
  const total = Math.min(15, Math.floor(minutesToday / 5));
  return Math.max(0, total - alreadyEarnedToday);
}
