// Normalisation et correction des réponses (§6).

const CONTRACTIONS: [string, string][] = [
  ["i'm", "i am"],
  ["you're", "you are"],
  ["we're", "we are"],
  ["they're", "they are"],
  ["he's", "he is"],
  ["she's", "she is"],
  ["it's", "it is"],
  ["that's", "that is"],
  ["what's", "what is"],
  ["where's", "where is"],
  ["who's", "who is"],
  ["how's", "how is"],
  ["there's", "there is"],
  ["isn't", "is not"],
  ["aren't", "are not"],
  ["wasn't", "was not"],
  ["weren't", "were not"],
  ["don't", "do not"],
  ["doesn't", "does not"],
  ["didn't", "did not"],
  ["can't", "cannot"],
  ["couldn't", "could not"],
  ["won't", "will not"],
  ["wouldn't", "would not"],
  ["shouldn't", "should not"],
  ["haven't", "have not"],
  ["hasn't", "has not"],
  ["hadn't", "had not"],
  ["i've", "i have"],
  ["you've", "you have"],
  ["we've", "we have"],
  ["they've", "they have"],
  ["i'll", "i will"],
  ["you'll", "you will"],
  ["we'll", "we will"],
  ["they'll", "they will"],
  ["he'll", "he will"],
  ["she'll", "she will"],
  ["it'll", "it will"],
  ["i'd", "i would"],
  ["you'd", "you would"],
  ["let's", "let us"],
];

/** Minuscules, apostrophes droites, sans ponctuation, espaces simples. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[“”]/g, '"')
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[.,!?;:"()¿¡…]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Développe les contractions pour comparer « I'm » et « I am ». */
export function expandContractions(s: string): string {
  let out = ` ${s} `;
  for (const [short, long] of CONTRACTIONS) {
    out = out.split(` ${short} `).join(` ${long} `);
  }
  return out.replace(/\s+/g, " ").trim();
}

export function canonical(s: string): string {
  return expandContractions(normalize(s));
}

export function isCorrect(given: string, expected: string, accepted: string[] = []): boolean {
  const g = canonical(given);
  if (!g) return false;
  return [expected, ...accepted].some((e) => canonical(e) === g);
}

/** Distance d'édition avec inversion de deux lettres voisines (une faute de frappe = 1). */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[m][n];
}

/** Levenshtein sur des listes de mots. */
export function wordDistance(a: string[], b: string[]): number {
  const m = a.length;
  const n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Similarité 0..1 entre transcription et phrase attendue (prononciation, §7). */
export function speechSimilarity(heard: string, expected: string): number {
  const a = canonical(heard).split(" ").filter(Boolean);
  const b = canonical(expected).split(" ").filter(Boolean);
  if (!b.length) return 0;
  const d = wordDistance(a, b);
  return Math.max(0, 1 - d / Math.max(a.length, b.length));
}

export const SPEAK_THRESHOLD = 0.8;

/**
 * Dictée : tolère casse, ponctuation, et une faute de frappe sur un mot long (≥ 5 lettres).
 */
export function isDictationCorrect(given: string, expected: string): boolean {
  if (isCorrect(given, expected)) return true;
  const a = canonical(given).split(" ");
  const b = canonical(expected).split(" ");
  if (a.length !== b.length) return false;
  let typos = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    if (b[i].length >= 5 && levenshtein(a[i], b[i]) === 1) typos++;
    else return false;
  }
  return typos <= 1;
}

/** Découpe une phrase en étiquettes (mots avec ponctuation retirée en fin). */
export function tokenize(sentence: string): string[] {
  return sentence
    .replace(/[.!?]+$/g, "")
    .split(/\s+/)
    .map((w) => w.replace(/[,;:]$/g, ""))
    .filter(Boolean);
}
