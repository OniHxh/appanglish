// Types du contenu pédagogique (cf. cahier des charges §12).

export type Word = { id: string; en: string; fr: string; emoji?: string; note?: string };

export type GrammarCard = {
  title: string;
  explanationFr: string;
  examples: { en: string; fr: string }[];
};

export type Dialogue = { title: string; lines: { speaker: string; en: string; fr: string }[] };

export type Question = { q: string; choices: string[]; answer: string };

export type ExerciseBody =
  | { type: "mcq_translate"; prompt: string; direction: "en-fr" | "fr-en"; choices: string[]; answer: string; wordId?: string }
  | { type: "word_order"; target: string; translation: string; distractors: string[]; accepted?: string[] }
  | { type: "listening"; audio: string; mode: "choose" | "build"; choices?: string[]; distractors?: string[]; answer: string; translation?: string }
  | { type: "fill_blank"; sentence: string; translation: string; choices: string[]; answer: string }
  | { type: "match_pairs"; pairs: { en: string; fr: string }[] }
  | { type: "speak"; sentence: string; translation: string }
  | { type: "dictation"; sentence: string; translation: string }
  | { type: "reading"; text: string; questions: Question[] }
  | { type: "dialogue_listening"; dialogue: Dialogue; questions: Question[] }
  | { type: "writing_model"; promptFr: string; models: string[]; checklistFr: string[] };

/** Métadonnées : section de la leçon et mots travaillés (pour la répétition espacée). */
export type ExerciseMeta = { section?: "main" | "dialogue" | "speak"; wordIds?: string[] };

export type Exercise = ExerciseBody & ExerciseMeta;

export type ExerciseType = Exercise["type"];

export type LessonKind = "lesson" | "review" | "unit_test" | "stage_test";

export type Lesson = {
  id: string;
  day: number;
  unit: number;
  kind: LessonKind;
  title: string;
  newWords: Word[];
  grammar?: GrammarCard;
  dialogue?: Dialogue;
  exercises: Exercise[];
  /** Phrases de la leçon (utilisées pour la compétence du jour et l'entraînement). */
  sentences: { en: string; fr: string }[];
};

export type Unit = {
  number: number;
  stage: 1 | 2 | 3;
  title: string;
  themeFr: string;
  color: string;
  emoji: string;
  lessons: Lesson[];
};
