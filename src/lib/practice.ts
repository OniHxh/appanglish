// Sessions générées à l'exécution : révision espacée, compétence du jour, entraînement libre.
import { WORD_BY_ID } from "../content/index";
import {
  dictation,
  fillBlank,
  hasBlank,
  listeningBuild,
  listeningChoose,
  matchPairs,
  mcqWord,
  pick,
  seeded,
  shuffle,
  speak,
  wordOrder,
  type Rng,
} from "../content/generate";
import { stripBrackets, type SourceSentence } from "../content/source";
import type { Exercise, Word } from "../types";
import { daysBetween } from "./dates";
import { dueWords } from "./leitner";
import type { Progress } from "./progress";
import { completedSources, currentStage } from "./game";

function knownWords(p: Progress): Word[] {
  return Object.keys(p.words).map((id) => WORD_BY_ID[id]).filter(Boolean);
}

/** Mots les plus ratés / les plus faibles d'abord. */
function weakWords(p: Progress): Word[] {
  return Object.entries(p.words)
    .sort((a, b) => b[1].wrong - a[1].wrong || a[1].box - b[1].box)
    .map(([id]) => WORD_BY_ID[id])
    .filter(Boolean);
}

function wordExercises(targets: Word[], pool: Word[], rng: Rng): Exercise[] {
  const out: Exercise[] = [];
  targets.forEach((w, i) => out.push(mcqWord(w, pool, i % 2 ? "fr-en" : "en-fr", rng)));
  return out;
}

export function buildSpaced(p: Progress, today: string): Exercise[] {
  const rng = seeded(Date.now());
  const pool = knownWords(p);
  const due = dueWords(p.words, today).map((id) => WORD_BY_ID[id]).filter(Boolean).slice(0, 16);
  if (!due.length || pool.length < 4) return [];
  const out = wordExercises(due, pool, rng);
  if (due.length >= 4) out.splice(Math.min(3, out.length), 0, matchPairs(pick(due, Math.min(5, due.length), rng)));
  return out;
}

export function buildPractice(p: Progress, count = 10): Exercise[] {
  const rng = seeded(Date.now());
  const pool = knownWords(p);
  const srcs = completedSources(p);
  if (pool.length < 4 || !srcs.length) return [];
  const sents = srcs.flatMap((s) => s.sentences);
  const weakSet = new Set(weakWords(p).slice(0, 15).map((w) => w.id));
  const weakSents = sents.filter((s) => [...weakSet].some((id) => ` ${stripBrackets(s.en).toLowerCase()} `.includes(` ${WORD_BY_ID[id].en.toLowerCase()} `)));
  const targets = pick(weakWords(p).slice(0, 12), 4, rng);
  const out: Exercise[] = [...wordExercises(targets, pool, rng), matchPairs(pick(pool, 5, rng))];
  const chosen = shuffle([...weakSents, ...sents], rng);
  const seen = new Set<string>();
  const makers = [
    (s: SourceSentence) => wordOrder(s, sents, pool, rng),
    (s: SourceSentence) => listeningChoose(s, sents, pool, rng),
    (s: SourceSentence) => (hasBlank(s) ? fillBlank(s, sents, pool, rng) : listeningBuild(s, sents, pool, rng)),
  ];
  for (const s of chosen) {
    if (out.length >= count) break;
    if (seen.has(s.en)) continue;
    seen.add(s.en);
    const ex = makers[out.length % makers.length](s);
    if (ex) out.push(ex);
  }
  return shuffle(out, rng);
}

export type SkillKind = "listening" | "speaking" | "dialogue" | "dictation";

export const SKILL_LABELS: Record<SkillKind, string> = {
  listening: "Écoute",
  speaking: "Prononciation",
  dialogue: "Mini-dialogues",
  dictation: "Dictée",
};

export function skillOfDay(p: Progress, today: string, micOk: boolean): SkillKind {
  const kinds: SkillKind[] = ["listening", "speaking", "dialogue"];
  if (currentStage(p) >= 2) kinds.push("dictation");
  const usable = micOk ? kinds : kinds.filter((k) => k !== "speaking");
  const n = Math.abs(daysBetween(p.createdAt, today));
  return usable[n % usable.length];
}

export function buildSkill(p: Progress, kind: SkillKind): Exercise[] {
  const rng = seeded(Date.now());
  const pool = knownWords(p);
  const srcs = completedSources(p);
  if (!srcs.length) return [];
  // Priorité aux leçons récentes.
  const recent = srcs.slice(-4);
  const sents = recent.flatMap((s) => s.sentences);
  const allSents = srcs.flatMap((s) => s.sentences);
  const fr = (s: SourceSentence) => s.fr;
  switch (kind) {
    case "listening":
      return pick(sents, 10, rng).map((s, i) =>
        i % 2 ? listeningBuild(s, allSents, pool, rng) : listeningChoose(s, allSents, pool, rng),
      );
    case "speaking":
      return pick([...sents, ...recent.flatMap((r) => r.dialogue.lines)], 8, rng).map((s) => speak(stripBrackets(s.en), fr(s), pool));
    case "dialogue": {
      const lines = recent.flatMap((r) => r.dialogue.lines.map((l) => ({ en: l.en, fr: l.fr, alt: l.alt })));
      const blanks = lines
        .filter(hasBlank)
        .map((l) => fillBlank(l, lines, pool, rng, "dialogue"))
        .filter((x): x is Exercise => !!x);
      const listen = pick(lines, 4, rng).map((l) => listeningChoose(l, lines, pool, rng));
      return shuffle([...pick(blanks, 8, rng), ...listen], rng);
    }
    case "dictation":
      return pick(sents, 8, rng).map((s) => dictation(s, pool));
  }
}
