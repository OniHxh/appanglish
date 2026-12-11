// Badges (§9).
import { UNIT_PLAN } from "../content/plan";
import type { Progress } from "./progress";
import { currentStreak } from "./streak";

export type Badge = { id: string; title: string; desc: string; icon: string; gems?: number; check: (p: Progress, today: string) => boolean };

const wordsLearned = (p: Progress) => Object.keys(p.words).length;
const lessonsDone = (p: Progress) => Object.keys(p.lessons).length;
const journalMinutes = (p: Progress) => p.journal.reduce((s, j) => s + j.minutes, 0);

const streakBadge = (n: number, gems: number): Badge => ({
  id: `streak-${n}`,
  title: `Série de ${n} jours`,
  desc: `${n} jours d'affilée`,
  icon: "🔥",
  gems,
  check: (p, t) => Math.max(p.streak.best, currentStreak(p.streak, t)) >= n,
});

const wordsBadge = (n: number): Badge => ({
  id: `words-${n}`,
  title: `${n} mots`,
  desc: `${n} mots et expressions appris`,
  icon: "📚",
  check: (p) => wordsLearned(p) >= n,
});

export const BADGES: Badge[] = [
  { id: "first-lesson", title: "Premier pas", desc: "Terminer sa première leçon", icon: "👣", check: (p) => lessonsDone(p) >= 1 },
  streakBadge(7, 20),
  streakBadge(30, 50),
  streakBadge(100, 100),
  streakBadge(200, 150),
  streakBadge(365, 250),
  wordsBadge(100),
  wordsBadge(500),
  wordsBadge(1000),
  wordsBadge(2000),
  { id: "perfect-1", title: "Sans faute", desc: "Une leçon parfaite", icon: "💎", check: (p) => p.stats.perfectLessons >= 1 },
  { id: "perfect-10", title: "10 sans faute", desc: "10 leçons parfaites", icon: "💎", check: (p) => p.stats.perfectLessons >= 10 },
  { id: "perfect-50", title: "50 sans faute", desc: "50 leçons parfaites", icon: "👑", check: (p) => p.stats.perfectLessons >= 50 },
  { id: "speak-1", title: "Première prononciation", desc: "Réussir un exercice de prononciation", icon: "🎤", check: (p) => p.stats.speakSuccess >= 1 },
  { id: "outside-10h", title: "Anglais partout", desc: "10 heures d'anglais hors appli", icon: "🎧", check: (p) => journalMinutes(p) >= 600 },
  ...UNIT_PLAN.map<Badge>((u) => ({
    id: `unit-${u.number}`,
    title: `Unité ${u.number} : ${u.title}`,
    desc: `Réussir le test de l'unité ${u.number} (≥ 70 %)`,
    icon: u.emoji,
    check: (p) => (p.lessons[`d${u.number * 10}`]?.bestScore ?? 0) >= 70,
  })),
  { id: "level-a1", title: "Niveau A1", desc: "Réussir le test de fin d'étape 1", icon: "🥉", check: (p) => (p.lessons["d90"]?.bestScore ?? 0) >= 70 },
  { id: "level-a2", title: "Niveau A2", desc: "Réussir le test de fin d'étape 2", icon: "🥈", check: (p) => (p.lessons["d180"]?.bestScore ?? 0) >= 70 },
  { id: "level-b1", title: "Niveau B1", desc: "Réussir le test final", icon: "🥇", check: (p) => (p.lessons["d360"]?.bestScore ?? 0) >= 70 },
];

/** Attribue les nouveaux badges (et leurs gemmes). */
export function awardBadges(p: Progress, today: string): { progress: Progress; newBadges: Badge[] } {
  const newBadges = BADGES.filter((b) => !p.badges[b.id] && b.check(p, today));
  if (!newBadges.length) return { progress: p, newBadges };
  const badges = { ...p.badges };
  let gems = p.gems;
  for (const b of newBadges) {
    badges[b.id] = today;
    gems += b.gems ?? 0;
  }
  return { progress: { ...p, badges, gems }, newBadges };
}
