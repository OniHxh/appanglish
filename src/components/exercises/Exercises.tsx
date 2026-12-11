// Composants des 10 types d'exercices (§6).
import { useEffect, useMemo, useRef, useState } from "react";
import { shuffle } from "../../content/generate";
import { isCorrect, isDictationCorrect, speechSimilarity, SPEAK_THRESHOLD, tokenize } from "../../lib/answer";
import { listen, speak } from "../../lib/speech";
import { sfx } from "../../lib/sfx";
import type { Exercise } from "../../types";
import { useStore } from "../../store";
import { Button, MiniSpeaker, SpeakerButtons } from "../ui";

export type Answer = {
  correct: boolean;
  expected?: string;
  /** Traduction / explication affichée dans le bandeau. */
  note?: string;
  /** Pas de cœur perdu (prononciation, écriture). */
  noPenalty?: boolean;
  skipped?: boolean;
  /** Mots ratés (associer les paires). */
  wrongWordIds?: string[];
  /** Ne compte pas dans le score (prononciation passée, écriture). */
  unscored?: boolean;
};

type Props<T extends Exercise["type"]> = {
  ex: Extract<Exercise, { type: T }>;
  checked: boolean;
  setAnswer: (a: Answer | null) => void;
  complete: (a: Answer) => void;
};

const rand = () => Math.random();

function useAutoplay(text: string, enabled = true) {
  const { p } = useStore();
  useEffect(() => {
    if (!enabled || !p.settings.autoplay) return;
    const t = setTimeout(() => void speak(text, { voiceURI: p.settings.voiceURI }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
}

// ---------- QCM ----------

export function McqTranslate({ ex, checked, setAnswer }: Props<"mcq_translate">) {
  const [sel, setSel] = useState<string | null>(null);
  const enPrompt = ex.direction === "en-fr";
  useAutoplay(ex.prompt, enPrompt);
  const choose = (c: string) => {
    if (checked) return;
    setSel(c);
    if (!enPrompt) void speak(c);
    setAnswer({ correct: c === ex.answer, expected: ex.answer });
  };
  return (
    <div className="ex">
      <h2 className="ex-title">{enPrompt ? "Que veut dire ce mot ?" : "Comment dit-on en anglais ?"}</h2>
      <div className="prompt-card">
        {enPrompt && <MiniSpeaker text={ex.prompt} />}
        <span className="prompt-text">{ex.prompt}</span>
      </div>
      <div className="choices">
        {ex.choices.map((c, i) => (
          <button
            key={c}
            className={`choice ${sel === c ? "selected" : ""} ${checked && c === ex.answer ? "right" : ""} ${checked && sel === c && c !== ex.answer ? "wrong" : ""}`}
            onClick={() => choose(c)}
            disabled={checked}
          >
            <span className="choice-key">{i + 1}</span>
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- Étiquettes (remettre dans l'ordre / écoute à reconstruire) ----------

function TokenBuilder({
  tokens,
  checked,
  onChange,
}: {
  tokens: string[];
  checked: boolean;
  onChange: (sentence: string, count: number) => void;
}) {
  const bank = useMemo(() => tokens.map((t, i) => ({ t, id: i })), [tokens]);
  const [picked, setPicked] = useState<number[]>([]);
  const update = (next: number[]) => {
    setPicked(next);
    onChange(next.map((i) => bank[i].t).join(" "), next.length);
  };
  return (
    <div className="builder">
      <div className="answer-line" aria-label="Ta réponse">
        {picked.map((i) => (
          <button key={i} className="token" disabled={checked} onClick={() => update(picked.filter((x) => x !== i))}>
            {bank[i].t}
          </button>
        ))}
      </div>
      <div className="bank">
        {bank.map((b) => (
          <button
            key={b.id}
            className={`token ${picked.includes(b.id) ? "used" : ""}`}
            disabled={checked || picked.includes(b.id)}
            onClick={() => {
              sfx.tap();
              update([...picked, b.id]);
            }}
          >
            {b.t}
          </button>
        ))}
      </div>
    </div>
  );
}

export function WordOrder({ ex, checked, setAnswer }: Props<"word_order">) {
  const tokens = useMemo(() => shuffle([...tokenize(ex.target), ...ex.distractors], rand), [ex]);
  return (
    <div className="ex">
      <h2 className="ex-title">Traduis cette phrase</h2>
      <div className="prompt-card fr">{ex.translation}</div>
      <TokenBuilder
        tokens={tokens}
        checked={checked}
        onChange={(s, n) => setAnswer(n ? { correct: isCorrect(s, ex.target, ex.accepted), expected: ex.target } : null)}
      />
    </div>
  );
}

export function Listening({ ex, checked, setAnswer }: Props<"listening">) {
  useAutoplay(ex.audio);
  const tokens = useMemo(() => (ex.mode === "build" ? shuffle([...tokenize(ex.answer), ...(ex.distractors ?? [])], rand) : []), [ex]);
  const [sel, setSel] = useState<string | null>(null);
  return (
    <div className="ex">
      <h2 className="ex-title">{ex.mode === "build" ? "Écris ce que tu entends" : "Qu'as-tu entendu ?"}</h2>
      <SpeakerButtons text={ex.audio} big />
      {ex.mode === "build" ? (
        <TokenBuilder
          tokens={tokens}
          checked={checked}
          onChange={(s, n) => setAnswer(n ? { correct: isCorrect(s, ex.answer), expected: ex.answer, note: ex.translation } : null)}
        />
      ) : (
        <div className="choices">
          {ex.choices?.map((c, i) => (
            <button
              key={c}
              className={`choice ${sel === c ? "selected" : ""} ${checked && c === ex.answer ? "right" : ""} ${checked && sel === c && c !== ex.answer ? "wrong" : ""}`}
              disabled={checked}
              onClick={() => {
                setSel(c);
                setAnswer({ correct: c === ex.answer, expected: ex.answer, note: ex.translation });
              }}
            >
              <span className="choice-key">{i + 1}</span>
              {c}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Texte à trous ----------

export function FillBlank({ ex, checked, setAnswer }: Props<"fill_blank">) {
  const [sel, setSel] = useState<string | null>(null);
  const [before, after] = ex.sentence.split("___");
  return (
    <div className="ex">
      <h2 className="ex-title">{ex.section === "dialogue" ? "Complète la réplique" : "Complète la phrase"}</h2>
      <div className="prompt-card sentence">
        {before}
        <span className={`blank ${sel ? "filled" : ""}`}>{sel ?? "     "}</span>
        {after}
      </div>
      <p className="translation">{ex.translation}</p>
      <div className="chips">
        {ex.choices.map((c) => (
          <button
            key={c}
            className={`token ${sel === c ? "selected" : ""} ${checked && c === ex.answer ? "right" : ""} ${checked && sel === c && c !== ex.answer ? "wrong" : ""}`}
            disabled={checked}
            onClick={() => {
              setSel(c);
              setAnswer({ correct: c === ex.answer, expected: ex.sentence.replace("___", ex.answer) });
            }}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- Associer les paires ----------

export function MatchPairs({ ex, complete }: Props<"match_pairs">) {
  const left = useMemo(() => shuffle(ex.pairs.map((p) => p.en), rand), [ex]);
  const right = useMemo(() => shuffle(ex.pairs.map((p) => p.fr), rand), [ex]);
  const [selL, setSelL] = useState<string | null>(null);
  const [selR, setSelR] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [flash, setFlash] = useState<string[]>([]);
  const missed = useRef(new Set<string>());

  const tryMatch = (l: string | null, r: string | null) => {
    if (!l || !r) return;
    const pair = ex.pairs.find((p) => p.en === l);
    if (pair?.fr === r) {
      sfx.tap();
      const next = [...done, l];
      setDone(next);
      setSelL(null);
      setSelR(null);
      if (next.length === ex.pairs.length) {
        const ids = (ex.wordIds ?? []).filter((_, i) => missed.current.has(ex.pairs[i]?.en));
        setTimeout(() => complete({ correct: true, wrongWordIds: ids, noPenalty: true }), 300);
      }
    } else {
      sfx.error();
      missed.current.add(l);
      setFlash([l, r]);
      setTimeout(() => {
        setFlash([]);
        setSelL(null);
        setSelR(null);
      }, 500);
    }
  };
  const doneFr = done.map((en) => ex.pairs.find((p) => p.en === en)!.fr);
  return (
    <div className="ex">
      <h2 className="ex-title">Associe les paires</h2>
      <div className="pairs">
        <div className="pairs-col">
          {left.map((l) => (
            <button
              key={l}
              className={`token pair ${selL === l ? "selected" : ""} ${done.includes(l) ? "done" : ""} ${flash.includes(l) ? "wrong" : ""}`}
              disabled={done.includes(l)}
              onClick={() => {
                void speak(l);
                setSelL(l);
                tryMatch(l, selR);
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="pairs-col">
          {right.map((r) => (
            <button
              key={r}
              className={`token pair ${selR === r ? "selected" : ""} ${doneFr.includes(r) ? "done" : ""} ${flash.includes(r) ? "wrong" : ""}`}
              disabled={doneFr.includes(r)}
              onClick={() => {
                setSelR(r);
                tryMatch(selL, r);
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Prononciation ----------

export function Speak({ ex, complete, onMute }: Props<"speak"> & { onMute: () => void }) {
  const [tries, setTries] = useState(0);
  const [heard, setHeard] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stopRef = useRef<() => void>(() => {});

  const start = async () => {
    setError(null);
    setListening(true);
    const { result, stop } = listen();
    stopRef.current = stop;
    try {
      const alts = await result;
      setListening(false);
      if (!alts.length) {
        setError("Je n'ai rien entendu. Réessaie en parlant près du micro.");
        return;
      }
      const best = alts.reduce((a, b) => (speechSimilarity(b, ex.sentence) > speechSimilarity(a, ex.sentence) ? b : a));
      const score = speechSimilarity(best, ex.sentence);
      setHeard(best);
      const n = tries + 1;
      setTries(n);
      if (score >= SPEAK_THRESHOLD) {
        sfx.success();
        complete({ correct: true, noPenalty: true, note: `Compris : « ${best} »` });
      } else if (n >= 3) {
        complete({ correct: false, noPenalty: true, unscored: true, expected: ex.sentence, note: `Compris : « ${best} »` });
      } else {
        sfx.error();
      }
    } catch (e) {
      setListening(false);
      const msg = (e as Error).message;
      setError(msg === "not-allowed" ? "Le micro n'est pas autorisé. Tu peux l'activer dans les réglages du navigateur." : "Le micro n'a pas fonctionné.");
    }
  };

  return (
    <div className="ex">
      <h2 className="ex-title">Lis cette phrase à voix haute</h2>
      <div className="prompt-card">
        <MiniSpeaker text={ex.sentence} />
        <span className="prompt-text">{ex.sentence}</span>
      </div>
      <p className="translation">{ex.translation}</p>
      <button className={`mic ${listening ? "on" : ""}`} onClick={listening ? () => stopRef.current() : start} aria-label="Parler">
        {listening ? "⏹" : "🎤"}
      </button>
      <p className="mic-hint">{listening ? "Je t'écoute…" : tries ? `Essai ${tries}/3` : "Touche le micro et parle"}</p>
      {heard && <p className="heard">J'ai compris : « {heard} »</p>}
      {error && <p className="heard error">{error}</p>}
      <div className="row center">
        <Button variant="ghost" onClick={() => complete({ correct: false, noPenalty: true, unscored: true, skipped: true })}>
          Passer
        </Button>
        <Button variant="ghost" onClick={onMute}>
          Je ne peux pas parler maintenant
        </Button>
      </div>
    </div>
  );
}

// ---------- Dictée ----------

export function Dictation({ ex, checked, setAnswer }: Props<"dictation">) {
  useAutoplay(ex.sentence);
  const [text, setText] = useState("");
  return (
    <div className="ex">
      <h2 className="ex-title">Écris ce que tu entends</h2>
      <SpeakerButtons text={ex.sentence} big />
      <textarea
        className="text-input"
        value={text}
        disabled={checked}
        autoCapitalize="sentences"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Tape la phrase en anglais"
        onChange={(e) => {
          setText(e.target.value);
          setAnswer(e.target.value.trim() ? { correct: isDictationCorrect(e.target.value, ex.sentence), expected: ex.sentence, note: ex.translation } : null);
        }}
      />
    </div>
  );
}

// ---------- Compréhension (lecture / dialogue) ----------

function Questions({
  questions,
  checked,
  onChange,
}: {
  questions: { q: string; choices: string[]; answer: string }[];
  checked: boolean;
  onChange: (answers: (string | null)[]) => void;
}) {
  const [ans, setAns] = useState<(string | null)[]>(questions.map(() => null));
  return (
    <div className="questions">
      {questions.map((q, qi) => (
        <div key={qi} className="question">
          <p className="q">{q.q}</p>
          <div className="chips">
            {q.choices.map((c) => (
              <button
                key={c}
                className={`token ${ans[qi] === c ? "selected" : ""} ${checked && c === q.answer ? "right" : ""} ${checked && ans[qi] === c && c !== q.answer ? "wrong" : ""}`}
                disabled={checked}
                onClick={() => {
                  const next = ans.map((a, i) => (i === qi ? c : a));
                  setAns(next);
                  onChange(next);
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function answerQuestions(qs: { answer: string }[], a: (string | null)[]): Answer | null {
  if (a.some((x) => x === null)) return null;
  const ok = qs.every((q, i) => q.answer === a[i]);
  return { correct: ok, expected: qs.map((q, i) => `${i + 1}. ${q.answer}`).join("  ") };
}

export function Reading({ ex, checked, setAnswer }: Props<"reading">) {
  return (
    <div className="ex">
      <h2 className="ex-title">Lis et réponds</h2>
      <div className="reading-text">{ex.text}</div>
      <Questions questions={ex.questions} checked={checked} onChange={(a) => setAnswer(answerQuestions(ex.questions, a))} />
    </div>
  );
}

export function DialogueListening({ ex, checked, setAnswer }: Props<"dialogue_listening">) {
  const { p } = useStore();
  const [playing, setPlaying] = useState(false);
  const speakers = useMemo(() => [...new Set(ex.dialogue.lines.map((l) => l.speaker))], [ex]);
  const play = async (slow = false) => {
    setPlaying(true);
    for (const l of ex.dialogue.lines) {
      await speak(l.en, { slow, voiceURI: p.settings.voiceURI, second: speakers.indexOf(l.speaker) % 2 === 1 });
    }
    setPlaying(false);
  };
  return (
    <div className="ex">
      <h2 className="ex-title">Écoute le dialogue et réponds</h2>
      <div className="speakers big">
        <button className={`speaker ${playing ? "playing" : ""}`} onClick={() => play(false)} aria-label="Écouter le dialogue">
          🔊
        </button>
        <button className="speaker slow" onClick={() => play(true)} aria-label="Écouter lentement">
          🐢
        </button>
      </div>
      <Questions questions={ex.questions} checked={checked} onChange={(a) => setAnswer(answerQuestions(ex.questions, a))} />
      {checked && (
        <div className="dialogue-box">
          {ex.dialogue.lines.map((l, i) => (
            <p key={i}>
              <b>{l.speaker} :</b> {l.en} <span className="muted">— {l.fr}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Écriture guidée ----------

export function WritingModel({ ex, complete }: Props<"writing_model">) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <div className="ex">
      <h2 className="ex-title">Écris en anglais</h2>
      <div className="prompt-card fr">{ex.promptFr}</div>
      <textarea className="text-input tall" value={text} onChange={(e) => setText(e.target.value)} placeholder="Écris ton message ici…" disabled={shown} />
      {!shown ? (
        <Button onClick={() => setShown(true)} disabled={!text.trim()}>
          Voir les réponses modèles
        </Button>
      ) : (
        <>
          <div className="dialogue-box">
            {ex.models.map((m, i) => (
              <p key={i}>
                <b>Modèle {i + 1} :</b> {m}
              </p>
            ))}
          </div>
          <ul className="checklist">
            {ex.checklistFr.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <div className="row">
            <Button variant="secondary" onClick={() => complete({ correct: false, noPenalty: true, unscored: true })}>
              À revoir
            </Button>
            <Button variant="success" onClick={() => complete({ correct: true, noPenalty: true, unscored: true })}>
              J'ai réussi
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export function ExerciseView(props: {
  ex: Exercise;
  checked: boolean;
  setAnswer: (a: Answer | null) => void;
  complete: (a: Answer) => void;
  onMute: () => void;
}) {
  const { ex, ...rest } = props;
  switch (ex.type) {
    case "mcq_translate":
      return <McqTranslate ex={ex} {...rest} />;
    case "word_order":
      return <WordOrder ex={ex} {...rest} />;
    case "listening":
      return <Listening ex={ex} {...rest} />;
    case "fill_blank":
      return <FillBlank ex={ex} {...rest} />;
    case "match_pairs":
      return <MatchPairs ex={ex} {...rest} />;
    case "speak":
      return <Speak ex={ex} {...rest} />;
    case "dictation":
      return <Dictation ex={ex} {...rest} />;
    case "reading":
      return <Reading ex={ex} {...rest} />;
    case "dialogue_listening":
      return <DialogueListening ex={ex} {...rest} />;
    case "writing_model":
      return <WritingModel ex={ex} {...rest} />;
  }
}

/** Types qui se valident seuls (pas de bouton « Vérifier »). */
export const SELF_CHECKED = new Set<Exercise["type"]>(["match_pairs", "speak", "writing_model"]);
