// npm run validate-content — vérifie la cohérence de tout le contenu (§12).
import { canonical, tokenize } from "../src/lib/answer";
import { LESSONS, UNITS } from "../src/content/index";
import type { Exercise } from "../src/types";

const errors: string[] = [];
const warn: string[] = [];
const err = (where: string, msg: string) => errors.push(`${where} : ${msg}`);

// Orthographe et vocabulaire britanniques à éviter.
const UK_SPELLING = [
  /\bcolour/i, /\bfavourite/i, /\bcentre\b/i, /\btheatre\b/i, /\btravell(ing|ed|er)/i, /\borganis/i,
  /\brealis/i, /\brecognis/i, /\bapologis/i, /\bhonour/i, /\bneighbour/i, /\blabour/i, /\bflavour/i,
  /\bmetre\b/i, /\blitre\b/i, /\bcheque\b/i, /\bprogramme\b/i, /\bgrey\b/i, /\bdefence\b/i, /\blicence\b/i,
  /\bpyjamas\b/i, /\bjewellery\b/i, /\bcatalogue\b/i, /\bmum\b/i,
];
const UK_VOCAB = [
  /\bflat\b/i, /\blift\b/i, /\bpetrol\b/i, /\bqueue\b/i, /\bloo\b/i, /\bmobile phone\b/i, /\bbiscuits?\b/i,
  /\bcrisps\b/i, /\bpavement\b/i, /\bunderground\b/i, /\bautumn\b/i, /\bpostcode\b/i, /\btrousers\b/i,
  /\bgo on holiday\b/i, /\bon holiday\b/i, /\bhire a car\b/i, /\btrainers\b/i, /\bfootball\b/i, /\bcinema\b/i,
];

function englishStrings(ex: Exercise): string[] {
  switch (ex.type) {
    case "mcq_translate":
      return ex.direction === "en-fr" ? [ex.prompt] : [...ex.choices];
    case "word_order":
      return [ex.target, ...ex.distractors, ...(ex.accepted ?? [])];
    case "listening":
      return [ex.audio, ex.answer, ...(ex.choices ?? []), ...(ex.distractors ?? [])];
    case "fill_blank":
      return [ex.sentence, ...ex.choices];
    case "match_pairs":
      return ex.pairs.map((p) => p.en);
    case "speak":
    case "dictation":
      return [ex.sentence];
    case "reading":
      return [ex.text, ...ex.questions.flatMap((q) => [q.q, ...q.choices])];
    case "dialogue_listening":
      return [...ex.dialogue.lines.map((l) => l.en), ...ex.questions.flatMap((q) => [q.q, ...q.choices])];
    case "writing_model":
      return ex.models;
  }
}

function checkExercise(where: string, ex: Exercise, introduced: Set<string>) {
  switch (ex.type) {
    case "mcq_translate":
    case "fill_blank":
      if (ex.choices.length < 3) err(where, `${ex.type} : moins de 3 choix`);
      if (!ex.choices.includes(ex.answer)) err(where, `${ex.type} : réponse « ${ex.answer} » absente des choix`);
      if (new Set(ex.choices.map(canonical)).size !== ex.choices.length) err(where, `${ex.type} : choix en double ${JSON.stringify(ex.choices)}`);
      break;
    case "word_order":
      if (tokenize(ex.target).length < 2) err(where, `word_order trop court : « ${ex.target} »`);
      break;
    case "listening":
      if (ex.mode === "choose" && !ex.choices?.includes(ex.answer)) err(where, "listening : réponse absente des choix");
      if (!ex.audio.trim()) err(where, "listening vide");
      break;
    case "match_pairs":
      if (ex.pairs.length < 3) err(where, "match_pairs : moins de 3 paires");
      if (new Set(ex.pairs.map((p) => p.fr)).size !== ex.pairs.length) err(where, "match_pairs : traductions en double");
      break;
    case "reading":
    case "dialogue_listening":
      ex.questions.forEach((q, i) => {
        if (!q.choices.includes(q.answer)) err(where, `${ex.type} question ${i + 1} : réponse absente des choix`);
      });
      break;
    case "speak":
    case "dictation":
      if (!ex.sentence.trim()) err(where, `${ex.type} vide`);
      if (!ex.translation.trim()) err(where, `${ex.type} sans traduction : « ${ex.sentence} »`);
      break;
    case "writing_model":
      if (!ex.models.length) err(where, "writing_model sans modèle");
      break;
  }
  for (const id of ex.wordIds ?? []) {
    if (!introduced.has(id)) err(where, `mot « ${id} » utilisé avant d'être introduit`);
  }
  for (const s of englishStrings(ex)) {
    for (const re of UK_SPELLING) if (re.test(s)) err(where, `orthographe britannique (${re}) dans « ${s} »`);
    for (const re of UK_VOCAB) if (re.test(s)) err(where, `vocabulaire britannique (${re}) dans « ${s} »`);
  }
}

// Jours consécutifs, ids uniques.
const days = LESSONS.map((l) => l.day);
days.forEach((d, i) => {
  if (d !== i + 1) err(`jour ${d}`, `numérotation avec un trou (attendu ${i + 1})`);
});
const ids = new Set<string>();
for (const l of LESSONS) {
  if (ids.has(l.id)) err(l.id, "id de leçon en double");
  ids.add(l.id);
}
const wordIds = new Set<string>();
const introduced = new Set<string>();
const wordEn = new Map<string, string>();
for (const l of LESSONS) {
  const where = `jour ${l.day} (${l.title})`;
  for (const w of l.newWords) {
    if (wordIds.has(w.id)) err(where, `id de mot en double : ${w.id}`);
    wordIds.add(w.id);
    introduced.add(w.id);
    const key = w.en === w.en.toUpperCase() && /[A-Z]/.test(w.en) ? w.en : canonical(w.en);
    if (wordEn.has(key)) err(where, `mot « ${w.en} » déjà introduit (${wordEn.get(key)})`);
    else wordEn.set(key, `jour ${l.day}`);
    for (const re of [...UK_SPELLING, ...UK_VOCAB]) if (re.test(w.en)) err(where, `mot britannique « ${w.en} »`);
  }
  if (!l.exercises.length) err(where, "aucun exercice");
  if (l.kind === "lesson") {
    if (l.newWords.length < 8 || l.newWords.length > 13) warn.push(`${where} : ${l.newWords.length} mots (8–12 attendus)`);
    const n = l.exercises.filter((e) => e.type !== "speak").length;
    if (n < 18 || n > 24) warn.push(`${where} : ${n} exercices (18–22 attendus)`);
    if (!l.dialogue) err(where, "pas de dialogue");
    for (const line of l.dialogue?.lines ?? []) {
      for (const re of [...UK_SPELLING, ...UK_VOCAB]) if (re.test(line.en)) err(where, `britannique dans le dialogue : « ${line.en} »`);
    }
  }
  l.exercises.forEach((ex, i) => checkExercise(`${where} ex.${i + 1}`, ex, introduced));
}

for (const u of UNITS) {
  if (u.lessons.length !== 10) err(`unité ${u.number}`, `${u.lessons.length} jours au lieu de 10`);
}

console.log(`Contenu : ${UNITS.length} unité(s), ${LESSONS.length} jour(s), ${wordIds.size} mots.`);
warn.forEach((w) => console.warn(`⚠️  ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`❌ ${e}`));
  console.error(`\n${errors.length} erreur(s).`);
  process.exit(1);
}
console.log("✅ Contenu valide.");
