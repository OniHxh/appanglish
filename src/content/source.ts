// Format « source » écrit à la main. Le générateur (generate.ts) en tire les exercices.
// Dans les phrases, le mot entre [crochets] est le trou des exercices « fill_blank ».
// `alt` donne les mauvaises réponses proposées pour ce trou.
import type { Exercise, GrammarCard, Word } from "../types";

export type SourceSentence = { en: string; fr: string; alt?: string[] };

export type LessonSource = {
  day: number;
  title: string;
  words: Word[];
  grammar?: GrammarCard;
  sentences: SourceSentence[];
  /** Répliques avec éventuellement des [crochets] pour les trous. */
  dialogue: { title: string; lines: { speaker: string; en: string; fr: string; alt?: string[] }[] };
  /** Phrases (sans crochets) à répéter au micro. */
  speak: string[];
  /** Exercices écrits à la main, ajoutés tels quels. */
  extra?: Exercise[];
};

export type UnitSource = {
  number: number;
  stage: 1 | 2 | 3;
  title: string;
  themeFr: string;
  color: string;
  emoji: string;
  /** 8 leçons : jours 1–4 et 6–9 de l'unité. */
  lessons: LessonSource[];
};

export const stripBrackets = (s: string) => s.replace(/\[|\]/g, "");
