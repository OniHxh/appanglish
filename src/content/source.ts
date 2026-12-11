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

// ---------- Format compact (unités 2+) ----------

type WordRow = [en: string, fr: string, emoji?: string, note?: string];
type SentRow = [en: string, fr: string, alt?: string[]];
type LineRow = [speaker: string, en: string, fr: string, alt?: string[]];

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Construit une leçon à partir de tableaux compacts. */
export function L(
  unit: number,
  day: number,
  title: string,
  words: WordRow[],
  grammar: [title: string, explanationFr: string, examples: [string, string][]] | null,
  sentences: SentRow[],
  dialogue: [title: string, lines: LineRow[]],
  speak: string[],
): LessonSource {
  return {
    day,
    title,
    words: words.map(([en, fr, emoji, note]) => ({ id: `u${unit}.${slug(en)}`, en, fr, emoji, note })),
    grammar: grammar ? { title: grammar[0], explanationFr: grammar[1], examples: grammar[2].map(([en, fr]) => ({ en, fr })) } : undefined,
    sentences: sentences.map(([en, fr, alt]) => ({ en, fr, alt })),
    dialogue: { title: dialogue[0], lines: dialogue[1].map(([speaker, en, fr, alt]) => ({ speaker, en, fr, alt })) },
    speak,
  };
}
