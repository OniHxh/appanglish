// Générateur d'exercices à partir du contenu source.
// Utilisé à la construction des leçons et, à l'exécution, pour l'entraînement et la compétence du jour.
import { tokenize } from "../lib/answer";
import type { Dialogue, Exercise, Lesson, Word } from "../types";
import { stripBrackets, type LessonSource, type SourceSentence } from "./source";

export type Rng = () => number;

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick<T>(arr: T[], n: number, rng: Rng): T[] {
  return shuffle(arr, rng).slice(0, n);
}

const uniq = <T>(a: T[]) => [...new Set(a)];

/** Ids des mots dont la forme anglaise apparaît dans le texte. */
export function wordIdsIn(text: string, lexicon: Word[]): string[] {
  const clean = (s: string) => s.replace(/[.,!?;:]/g, " ").replace(/\s+/g, " ").trim();
  const raw = ` ${clean(text)} `;
  const low = raw.toLowerCase();
  return lexicon
    .filter((w) => {
      const en = clean(w.en);
      if (!en) return false;
      // Sigles (AM, PM, TV…) : comparaison sensible à la casse.
      const acronym = /[A-Z]/.test(en) && en === en.toUpperCase();
      return acronym ? raw.includes(` ${en} `) : low.includes(` ${en.toLowerCase()} `);
    })
    .map((w) => w.id);
}

// ---------- Fabriques d'exercices ----------

export function mcqWord(w: Word, pool: Word[], direction: "en-fr" | "fr-en", rng: Rng): Exercise {
  const key = direction === "en-fr" ? "fr" : "en";
  const others = uniq(pool.filter((p) => p.id !== w.id && p[key] !== w[key]).map((p) => p[key]));
  const choices = shuffle([w[key], ...pick(others, 3, rng)], rng);
  return {
    type: "mcq_translate",
    prompt: direction === "en-fr" ? w.en : w.fr,
    direction,
    choices,
    answer: w[key],
    wordId: w.id,
    wordIds: [w.id],
  };
}

export function matchPairs(words: Word[]): Exercise {
  return {
    type: "match_pairs",
    pairs: words.map((w) => ({ en: w.en, fr: w.fr })),
    wordIds: words.map((w) => w.id),
  };
}

function distractorTokens(target: string, others: string[], n: number, rng: Rng): string[] {
  const own = new Set(tokenize(target).map((t) => t.toLowerCase()));
  const pool = uniq(others.flatMap((s) => tokenize(s))).filter((t) => !own.has(t.toLowerCase()));
  return pick(pool, n, rng);
}

export function wordOrder(s: SourceSentence, others: SourceSentence[], lexicon: Word[], rng: Rng): Exercise {
  const target = stripBrackets(s.en);
  return {
    type: "word_order",
    target,
    translation: s.fr,
    distractors: distractorTokens(target, others.map((o) => stripBrackets(o.en)), 2, rng),
    wordIds: wordIdsIn(target, lexicon),
  };
}

export function listeningChoose(s: SourceSentence, others: SourceSentence[], lexicon: Word[], rng: Rng): Exercise {
  const answer = stripBrackets(s.en);
  const alts = uniq(others.map((o) => stripBrackets(o.en))).filter((o) => o !== answer);
  return {
    type: "listening",
    audio: answer,
    mode: "choose",
    choices: shuffle([answer, ...pick(alts, 2, rng)], rng),
    answer,
    translation: s.fr,
    wordIds: wordIdsIn(answer, lexicon),
  };
}

export function listeningBuild(s: SourceSentence, others: SourceSentence[], lexicon: Word[], rng: Rng): Exercise {
  const answer = stripBrackets(s.en);
  return {
    type: "listening",
    audio: answer,
    mode: "build",
    distractors: distractorTokens(answer, others.map((o) => stripBrackets(o.en)), 2, rng),
    answer,
    translation: s.fr,
    wordIds: wordIdsIn(answer, lexicon),
  };
}

const BLANK = /\[([^\]]+)\]/;

export function hasBlank(s: { en: string }): boolean {
  return BLANK.test(s.en);
}

/** Phrase à trou à partir d'une phrase contenant [mot]. */
export function fillBlank(
  s: SourceSentence,
  others: SourceSentence[],
  lexicon: Word[],
  rng: Rng,
  section?: Exercise["section"],
): Exercise | null {
  const m = s.en.match(BLANK);
  if (!m) return null;
  const answer = m[1];
  let wrong = s.alt ?? [];
  if (wrong.length < 2) {
    const fromOthers = others
      .map((o) => o.en.match(BLANK)?.[1])
      .filter((x): x is string => !!x && x.toLowerCase() !== answer.toLowerCase());
    wrong = uniq([...wrong, ...pick(uniq(fromOthers), 3 - wrong.length, rng)]);
  }
  wrong = wrong.filter((w) => w.toLowerCase() !== answer.toLowerCase()).slice(0, 3);
  const sentence = stripBrackets(s.en.replace(BLANK, "___"));
  return {
    type: "fill_blank",
    sentence,
    translation: s.fr,
    choices: shuffle([answer, ...wrong], rng),
    answer,
    section,
    wordIds: wordIdsIn(stripBrackets(s.en), lexicon),
  };
}

export function speak(sentence: string, fr: string, lexicon: Word[]): Exercise {
  return { type: "speak", sentence, translation: fr, section: "speak", wordIds: wordIdsIn(sentence, lexicon) };
}

export function dictation(s: SourceSentence, lexicon: Word[]): Exercise {
  const sentence = stripBrackets(s.en);
  return { type: "dictation", sentence, translation: s.fr, wordIds: wordIdsIn(sentence, lexicon) };
}

export function cleanDialogue(d: LessonSource["dialogue"]): Dialogue {
  return { title: d.title, lines: d.lines.map((l) => ({ speaker: l.speaker, en: stripBrackets(l.en), fr: l.fr })) };
}

// ---------- Construction des leçons ----------

type Pools = { prevWords: Word[]; prevSentences: SourceSentence[] };

export function buildLesson(src: LessonSource, unit: number, pools: Pools): Lesson {
  const rng = seeded(src.day * 7919);
  const lexicon = [...pools.prevWords, ...src.words];
  const wordPool = src.words.length >= 4 ? src.words : lexicon;
  const sent = src.sentences;
  const main: Exercise[] = [];

  // Vocabulaire : QCM dans les deux sens + associer les paires.
  const ws = shuffle(src.words, rng);
  ws.slice(0, 4).forEach((w) => main.push(mcqWord(w, wordPool, "en-fr", rng)));
  ws.slice(4, 7).forEach((w) => main.push(mcqWord(w, wordPool, "fr-en", rng)));
  main.push(matchPairs(pick(src.words, 5, rng)));

  // Phrases.
  const ss = shuffle(sent, rng);
  const allSent = [...sent, ...pools.prevSentences];
  ss.slice(0, 3).forEach((s) => main.push(wordOrder(s, allSent, lexicon, rng)));
  if (ss[3]) main.push(listeningChoose(ss[3], allSent, lexicon, rng));
  if (ss[4]) main.push(listeningBuild(ss[4], allSent, lexicon, rng));
  sent
    .filter(hasBlank)
    .slice(0, 3)
    .forEach((s) => {
      const ex = fillBlank(s, sent, lexicon, rng);
      if (ex) main.push(ex);
    });

  // Réutilisation (~30 % des exercices de phrase) : mots et phrases des leçons précédentes.
  if (pools.prevWords.length >= 4) {
    pick(pools.prevWords, 2, rng).forEach((w) => main.push(mcqWord(w, pools.prevWords, rng() < 0.5 ? "en-fr" : "fr-en", rng)));
  }
  if (pools.prevSentences.length) {
    pick(pools.prevSentences, 2, rng).forEach((s, i) =>
      main.push(i === 0 ? wordOrder(s, allSent, lexicon, rng) : listeningChoose(s, allSent, lexicon, rng)),
    );
  }

  // Mise en situation : trous dans le dialogue.
  const dlines = src.dialogue.lines.map((l) => ({ en: l.en, fr: l.fr, alt: l.alt }));
  const dialogueEx = dlines
    .filter(hasBlank)
    .slice(0, 3)
    .map((l) => fillBlank(l, dlines, lexicon, rng, "dialogue"))
    .filter((x): x is Exercise => !!x);

  const speakEx = src.speak.slice(0, 2).map((s) => {
    const fr =
      sent.find((x) => stripBrackets(x.en) === s)?.fr ??
      dlines.find((x) => stripBrackets(x.en) === s)?.fr ??
      src.grammar?.examples.find((x) => x.en === s)?.fr ??
      "";
    return speak(s, fr, lexicon);
  });

  return {
    id: `d${src.day}`,
    day: src.day,
    unit,
    kind: "lesson",
    title: src.title,
    newWords: src.words,
    grammar: src.grammar,
    dialogue: cleanDialogue(src.dialogue),
    exercises: [...interleave(main, rng), ...dialogueEx, ...(src.extra ?? []), ...speakEx],
    sentences: sent.map((s) => ({ en: stripBrackets(s.en), fr: s.fr })),
  };
}

/** Mélange en évitant deux exercices du même type à la suite quand c'est possible. */
function interleave(list: Exercise[], rng: Rng): Exercise[] {
  const rest = shuffle(list, rng);
  const out: Exercise[] = [];
  while (rest.length) {
    const prev = out[out.length - 1]?.type;
    const i = rest.findIndex((e) => e.type !== prev);
    out.push(rest.splice(i === -1 ? 0 : i, 1)[0]);
  }
  return out;
}

/** Exercices de révision / test, tirés de plusieurs leçons. */
export function mixedExercises(
  sources: LessonSource[],
  allWords: Word[],
  count: number,
  rng: Rng,
  opts: { dictation?: boolean } = {},
): Exercise[] {
  const words = sources.flatMap((s) => s.words);
  const sents = sources.flatMap((s) => s.sentences);
  const pool = words.length >= 4 ? words : allWords;
  const out: Exercise[] = [];
  const ws = shuffle(words, rng);
  const ss = shuffle(sents, rng);
  const nWords = Math.round(count * 0.4);
  ws.slice(0, nWords - 1).forEach((w, i) => out.push(mcqWord(w, pool, i % 2 ? "fr-en" : "en-fr", rng)));
  out.push(matchPairs(pick(words, 5, rng)));
  let i = 0;
  const makers = [
    (s: SourceSentence) => wordOrder(s, sents, allWords, rng),
    (s: SourceSentence) => listeningChoose(s, sents, allWords, rng),
    (s: SourceSentence) => (hasBlank(s) ? fillBlank(s, sents, allWords, rng) : wordOrder(s, sents, allWords, rng)),
    (s: SourceSentence) => listeningBuild(s, sents, allWords, rng),
    ...(opts.dictation ? [(s: SourceSentence) => dictation(s, allWords)] : []),
  ];
  while (out.length < count && i < ss.length) {
    const ex = makers[i % makers.length](ss[i]);
    if (ex) out.push(ex);
    i++;
  }
  return interleave(out, rng);
}
