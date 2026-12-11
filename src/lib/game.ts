// Règles du jeu : déblocage, séance du jour, fin de session (XP, gemmes, cœurs, série, mots).
import { LESSONS, LESSON_BY_DAY, UNIT_SOURCES } from "../content/index";
import type { Lesson } from "../types";
import { awardBadges, type Badge } from "./badges";
import { dueWords, newWordState, review } from "./leitner";
import {
  MAX_FREEZES,
  MAX_HEARTS,
  MAX_NEW_LESSONS_PER_DAY,
  emptyDay,
  type DayRecord,
  type GoalMinutes,
  type Progress,
} from "./progress";
import { SHOP } from "./shop";
import { markGoal, reconcile } from "./streak";
import { XP, journalXp, levelFromXp, unitTestXp } from "./xp";

export type Mode = "lesson" | "spaced" | "skill" | "practice";
export type Block = "review" | "lesson" | "skill" | "practice";

export const BLOCK_LABELS: Record<Block, { title: string; icon: string; minutes: string }> = {
  review: { title: "Révision espacée", icon: "🔁", minutes: "5–10 min" },
  lesson: { title: "Leçon du jour", icon: "📘", minutes: "15–20 min" },
  skill: { title: "Compétence du jour", icon: "🎧", minutes: "10–15 min" },
  practice: { title: "Entraînement libre", icon: "💪", minutes: "10–15 min" },
};

export function plannedBlocks(goal: GoalMinutes): Block[] {
  if (goal === 30) return ["review", "lesson"];
  if (goal === 45) return ["review", "lesson", "skill"];
  return ["review", "lesson", "skill", "practice"];
}

export function day(p: Progress, today: string): DayRecord {
  return p.days[today] ?? emptyDay();
}

export function nextLesson(p: Progress): Lesson | undefined {
  return LESSONS.find((l) => !p.lessons[l.id]);
}

export function isUnlocked(p: Progress, l: Lesson): boolean {
  if (p.lessons[l.id]) return true;
  const prev = LESSON_BY_DAY[l.day - 1];
  return !prev || !!p.lessons[prev.id];
}

export type LockReason = null | "locked" | "daily-limit" | "no-hearts";

export function canStart(p: Progress, l: Lesson, today: string): LockReason {
  if (!isUnlocked(p, l)) return "locked";
  const first = !p.lessons[l.id];
  if (first && day(p, today).newLessons >= MAX_NEW_LESSONS_PER_DAY) return "daily-limit";
  if (l.kind === "lesson" && p.hearts <= 0) return "no-hearts";
  return null;
}

export function isBlockDone(p: Progress, b: Block, today: string): boolean {
  const d = day(p, today);
  if (d.blocks.includes(b)) return true;
  if (b === "review") return dueWords(p.words, today).length === 0;
  if (b === "lesson") return !nextLesson(p) && d.blocks.length > 0; // contenu épuisé
  return false;
}

export function goalReached(p: Progress, today: string): boolean {
  return plannedBlocks(p.settings.goalMinutes).every((b) => isBlockDone(p, b, today));
}

export function wordsLearnedIds(p: Progress): string[] {
  return Object.keys(p.words);
}

/** Jour de parcours atteint (pour l'aperçu d'import). */
export function dayReached(p: Progress): number {
  const done = LESSONS.filter((l) => p.lessons[l.id]).map((l) => l.day);
  return done.length ? Math.max(...done) : 0;
}

export function currentStage(p: Progress): 1 | 2 | 3 {
  const d = dayReached(p);
  return d >= 180 ? 3 : d >= 90 ? 2 : 1;
}

/** Leçons terminées, avec leurs sources (pour générer entraînements et compétences). */
export function completedSources(p: Progress) {
  return UNIT_SOURCES.flatMap((u) => u.lessons).filter((s) => p.lessons[`d${s.day}`]);
}

// ---------- Fin de session ----------

export type SessionResult = {
  mode: Mode;
  lesson?: Lesson;
  correct: number;
  total: number;
  seconds: number;
  /** Résultat par mot : true si jamais raté pendant la session. */
  words: Record<string, boolean>;
  speakSuccess: number;
  /** La leçon a été abandonnée (0 cœur) : pas de progression de leçon. */
  failed?: boolean;
};

export type SessionOutcome = {
  progress: Progress;
  xp: number;
  gems: number;
  hearts: number;
  newBadges: Badge[];
  levelUp: number | null;
  goalJustReached: boolean;
  score: number;
};

export function finishSession(p0: Progress, r: SessionResult, today: string): SessionOutcome {
  let p: Progress = structuredClone(p0);
  const d: DayRecord = { ...day(p, today) };
  const wasGoal = goalReached(p0, today);
  const score = r.total ? Math.round((r.correct / r.total) * 100) : 100;
  const perfect = r.correct === r.total;
  let xp = 0;
  let gems = 0;
  let hearts = 0;

  p.stats.exercisesDone += r.total;
  p.stats.correct += r.correct;
  p.stats.speakSuccess += r.speakSuccess;

  // Mots : répétition espacée.
  const touched = Object.entries(r.words);
  for (const [id, ok] of touched) {
    const s = p.words[id];
    if (!s) continue; // nouveau mot : géré plus bas
    if (!ok) p.words[id] = review(s, false, today);
    else if (s.due <= today || r.mode === "spaced") p.words[id] = review(s, true, today);
  }

  if (r.mode === "lesson" && r.lesson && !r.failed) {
    const l = r.lesson;
    const prev = p.lessons[l.id];
    for (const w of l.newWords) if (!p.words[w.id]) p.words[w.id] = newWordState(today);
    if (l.kind === "unit_test" || l.kind === "stage_test") {
      xp = unitTestXp(score);
      if (score >= 70 && (prev?.bestScore ?? 0) < 70) gems += 20;
    } else if (prev) {
      xp = XP.redoLesson;
    } else {
      xp = XP.lesson + (perfect ? XP.perfectBonus : 0);
      gems += perfect ? 10 : 5;
    }
    if (perfect && l.kind === "lesson") p.stats.perfectLessons++;
    p.lessons[l.id] = {
      completedAt: prev?.completedAt ?? today,
      bestScore: Math.max(prev?.bestScore ?? 0, score),
      attempts: (prev?.attempts ?? 0) + 1,
      perfect: (prev?.perfect ?? false) || perfect,
    };
    if (!prev) {
      d.newLessons++;
      if (!d.blocks.includes("lesson")) d.blocks = [...d.blocks, "lesson"];
    }
  } else if (r.mode !== "lesson") {
    xp = XP.practice;
    const block: Block = r.mode === "spaced" ? "review" : r.mode;
    if (!d.blocks.includes(block)) d.blocks = [...d.blocks, block];
    if (r.mode === "practice" && p.hearts < MAX_HEARTS) {
      p.hearts++;
      hearts = 1;
    }
  }

  d.xp += xp;
  p.days = { ...p.days, [today]: d };
  p.xp += xp;
  p.gems += gems;

  const goalJustReached = !wasGoal && goalReached(p, today);
  if (goalReached(p, today)) p.streak = markGoal(p.streak, today);

  const awarded = awardBadges(p, today);
  p = awarded.progress;
  const before = levelFromXp(p0.xp);
  const after = levelFromXp(p.xp);
  return {
    progress: p,
    xp,
    gems: p.gems - p0.gems,
    hearts,
    newBadges: awarded.newBadges,
    levelUp: after > before ? after : null,
    goalJustReached,
    score,
  };
}

export function loseHeart(p: Progress): Progress {
  return { ...p, hearts: Math.max(0, p.hearts - 1) };
}

/** Au lancement : consomme les gels de série pour les jours manqués. */
export function startOfDay(p: Progress, today: string): Progress {
  const streak = reconcile(p.streak, today);
  return streak === p.streak ? p : { ...p, streak };
}

export function buy(p: Progress, itemId: string): { progress: Progress; error?: string } {
  const item = SHOP.find((i) => i.id === itemId);
  if (!item) return { progress: p, error: "Objet inconnu" };
  if (p.gems < item.price) return { progress: p, error: "Pas assez de gemmes" };
  if (item.kind === "freeze") {
    if (p.streak.freezes >= MAX_FREEZES) return { progress: p, error: "Tu as déjà 2 gels de série" };
    return { progress: { ...p, gems: p.gems - item.price, streak: { ...p.streak, freezes: p.streak.freezes + 1 } } };
  }
  if (item.kind === "hearts") {
    if (p.hearts >= MAX_HEARTS) return { progress: p, error: "Tes cœurs sont déjà pleins" };
    return { progress: { ...p, gems: p.gems - item.price, hearts: MAX_HEARTS } };
  }
  if (p.inventory.owned.includes(item.id)) return { progress: p, error: "Déjà acheté" };
  return {
    progress: {
      ...p,
      gems: p.gems - item.price,
      inventory: { owned: [...p.inventory.owned, item.id], equipped: [...p.inventory.equipped, item.id] },
    },
  };
}

export function toggleEquip(p: Progress, itemId: string): Progress {
  const eq = p.inventory.equipped.includes(itemId)
    ? p.inventory.equipped.filter((i) => i !== itemId)
    : [...p.inventory.equipped, itemId];
  return { ...p, inventory: { ...p.inventory, equipped: eq } };
}

export function logJournal(p: Progress, activity: string, minutes: number, today: string): { progress: Progress; xp: number } {
  const d = { ...day(p, today) };
  d.journalMinutes += minutes;
  const xp = journalXp(d.journalMinutes, d.journalXp);
  d.journalXp += xp;
  d.xp += xp;
  const next: Progress = {
    ...p,
    xp: p.xp + xp,
    days: { ...p.days, [today]: d },
    journal: [...p.journal, { date: today, activity, minutes }],
  };
  return { progress: awardBadges(next, today).progress, xp };
}

export function addActiveSeconds(p: Progress, seconds: number, today: string): Progress {
  const d = day(p, today);
  return { ...p, days: { ...p.days, [today]: { ...d, seconds: d.seconds + seconds } } };
}

export function totalSeconds(p: Progress): number {
  return Object.values(p.days).reduce((s, d) => s + d.seconds, 0);
}

export function totalJournalMinutes(p: Progress): number {
  return p.journal.reduce((s, j) => s + j.minutes, 0);
}
