// Progression utilisateur : un seul objet versionné, stocké en localStorage (§12).
import { localDate } from "./dates";
import type { StreakState } from "./streak";
import type { WordState } from "./leitner";

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = "appanglish.progress";
export const MAX_HEARTS = 5;
export const MAX_FREEZES = 2;
export const MAX_NEW_LESSONS_PER_DAY = 2;

export type GoalMinutes = 30 | 45 | 60;

export type Settings = {
  goalMinutes: GoalMinutes;
  voiceURI?: string;
  autoplay: boolean;
  sounds: boolean;
  mic: boolean;
  micMutedUntil?: number;
};

export type LessonRecord = { completedAt: string; bestScore: number; attempts: number; perfect: boolean };

export type DayRecord = {
  seconds: number;
  blocks: string[]; // blocs de la séance terminés : "review" | "lesson" | "skill" | "practice"
  newLessons: number;
  xp: number;
  journalMinutes: number;
  journalXp: number;
};

export type JournalEntry = { date: string; activity: string; minutes: number };

export type Progress = {
  schemaVersion: number;
  createdAt: string;
  onboarded: boolean;
  settings: Settings;
  lessons: Record<string, LessonRecord>;
  xp: number;
  hearts: number;
  gems: number;
  streak: StreakState;
  days: Record<string, DayRecord>;
  words: Record<string, WordState>;
  badges: Record<string, string>;
  inventory: { owned: string[]; equipped: string[] };
  stats: { perfectLessons: number; speakSuccess: number; exercisesDone: number; correct: number };
  journal: JournalEntry[];
  lastExport?: string;
};

export function defaultProgress(today = localDate()): Progress {
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: today,
    onboarded: false,
    settings: { goalMinutes: 45, autoplay: true, sounds: true, mic: true },
    lessons: {},
    xp: 0,
    hearts: MAX_HEARTS,
    gems: 0,
    streak: { goalDays: [], frozenDays: [], freezes: 0, best: 0 },
    days: {},
    words: {},
    badges: {},
    inventory: { owned: [], equipped: [] },
    stats: { perfectLessons: 0, speakSuccess: 0, exercisesDone: 0, correct: 0 },
    journal: [],
  };
}

export function emptyDay(): DayRecord {
  return { seconds: 0, blocks: [], newLessons: 0, xp: 0, journalMinutes: 0, journalXp: 0 };
}

/** Migrations successives. Chaque entrée transforme la version n en n+1. */
const MIGRATIONS: Record<number, (p: any) => any> = {
  // 1: (p) => ({ ...p, nouveauChamp: ..., schemaVersion: 2 }),
};

export function migrate(raw: any): Progress {
  if (!raw || typeof raw !== "object" || typeof raw.schemaVersion !== "number") {
    throw new Error("Format de progression invalide");
  }
  if (raw.schemaVersion > SCHEMA_VERSION) {
    throw new Error("Cette sauvegarde vient d'une version plus récente de l'appli");
  }
  let p = raw;
  while (p.schemaVersion < SCHEMA_VERSION) {
    const step = MIGRATIONS[p.schemaVersion];
    if (!step) throw new Error(`Migration manquante depuis la version ${p.schemaVersion}`);
    p = step(p);
  }
  // Complète les champs absents avec les valeurs par défaut.
  const d = defaultProgress(p.createdAt ?? localDate());
  return {
    ...d,
    ...p,
    settings: { ...d.settings, ...p.settings },
    streak: { ...d.streak, ...p.streak },
    inventory: { ...d.inventory, ...p.inventory },
    stats: { ...d.stats, ...p.stats },
  };
}

export function validateProgress(raw: unknown): Progress {
  const p = migrate(raw);
  const checks: [boolean, string][] = [
    [typeof p.xp === "number" && p.xp >= 0, "xp"],
    [typeof p.gems === "number", "gems"],
    [typeof p.hearts === "number", "hearts"],
    [typeof p.lessons === "object", "lessons"],
    [typeof p.words === "object", "words"],
    [Array.isArray(p.streak.goalDays), "streak"],
  ];
  const bad = checks.find(([ok]) => !ok);
  if (bad) throw new Error(`Champ invalide : ${bad[1]}`);
  return p;
}

export function load(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    return migrate(JSON.parse(raw));
  } catch {
    return defaultProgress();
  }
}

export function save(p: Progress): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

export function exportJson(p: Progress): string {
  return JSON.stringify({ app: "appanglish", exportedAt: new Date().toISOString(), progress: p }, null, 2);
}

export function parseImport(text: string): Progress {
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Le fichier n'est pas un JSON valide");
  }
  const raw = data?.app === "appanglish" ? data.progress : data;
  return validateProgress(raw);
}
