// Assemble les unités : leçons (jours 1–4, 6–9), révision (jour 5), test d'unité (jour 10).
import type { Lesson, Unit, Word } from "../types";
import { buildLesson, mixedExercises, seeded } from "./generate";
import type { LessonSource, UnitSource } from "./source";
import unit01 from "./unit01";

export const UNIT_SOURCES: UnitSource[] = [unit01];

function buildUnits(sources: UnitSource[]): Unit[] {
  const prevWords: Word[] = [];
  const prevSentences: LessonSource["sentences"] = [];
  const units: Unit[] = [];

  for (const u of sources) {
    const base = (u.number - 1) * 10;
    const lessons: Lesson[] = [];
    const done: LessonSource[] = [];

    for (const src of u.lessons) {
      if (src.day === base + 6) {
        // Jour 5 : révision des jours 1–4.
        lessons.push(makeReview(u, base + 5, done.slice(-4), prevWords));
      }
      lessons.push(buildLesson(src, u.number, { prevWords: [...prevWords], prevSentences: [...prevSentences] }));
      done.push(src);
      prevWords.push(...src.words);
      prevSentences.push(...src.sentences);
    }
    lessons.push(makeTest(u, base + 10, done, prevWords));
    lessons.sort((a, b) => a.day - b.day);
    units.push({ number: u.number, stage: u.stage, title: u.title, themeFr: u.themeFr, color: u.color, emoji: u.emoji, lessons });
  }
  return units;
}

function makeReview(u: UnitSource, day: number, srcs: LessonSource[], allWords: Word[]): Lesson {
  const words = srcs.flatMap((s) => s.words);
  return {
    id: `d${day}`,
    day,
    unit: u.number,
    kind: "review",
    title: "Révision",
    newWords: [],
    exercises: mixedExercises(srcs, [...allWords], 20, seeded(day * 31), { dictation: u.stage > 1 }),
    sentences: srcs.flatMap((s) => s.sentences.map((x) => ({ en: x.en.replace(/\[|\]/g, ""), fr: x.fr }))),
    ...(words.length ? {} : {}),
  };
}

function makeTest(u: UnitSource, day: number, srcs: LessonSource[], allWords: Word[]): Lesson {
  return {
    id: `d${day}`,
    day,
    unit: u.number,
    kind: "unit_test",
    title: `Test de l'unité ${u.number}`,
    newWords: [],
    exercises: mixedExercises(srcs, [...allWords], 20, seeded(day * 53), { dictation: u.stage > 1 }),
    sentences: [],
  };
}

export const UNITS: Unit[] = buildUnits(UNIT_SOURCES);
export const LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons);
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const LESSON_BY_DAY: Record<number, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.day, l]));
export const ALL_WORDS: Word[] = LESSONS.flatMap((l) => l.newWords);
export const WORD_BY_ID: Record<string, Word> = Object.fromEntries(ALL_WORDS.map((w) => [w.id, w]));
export const LAST_CONTENT_DAY = LESSONS.length ? Math.max(...LESSONS.map((l) => l.day)) : 0;
