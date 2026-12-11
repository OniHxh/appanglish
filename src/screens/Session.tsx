// Déroulé d'une session : leçon, révision, test, entraînement, compétence du jour.
import { useEffect, useMemo, useRef, useState } from "react";
import { ExerciseView, SELF_CHECKED, type Answer } from "../components/exercises/Exercises";
import { Mascot } from "../components/Mascot";
import { Button, Modal, ProgressBar, SpeakerButtons } from "../components/ui";
import { finishSession, loseHeart, type Mode, type SessionOutcome } from "../lib/game";
import { CORRECT_MESSAGES, WRONG_MESSAGES, pickMsg } from "../lib/mascot-messages";
import { sfx } from "../lib/sfx";
import { recognitionAvailable, speak, stopSpeaking } from "../lib/speech";
import { useStore } from "../store";
import type { Exercise, Lesson } from "../types";

export type SessionConfig = {
  mode: Mode;
  title: string;
  exercises: Exercise[];
  lesson?: Lesson;
};

type Step =
  | { kind: "word"; index: number }
  | { kind: "grammar" }
  | { kind: "dialogue" }
  | { kind: "ex"; ex: Exercise; orig: number; retry: boolean };

/** Les exercices de prononciation sont retirés si le micro n'est pas utilisable. */
export function micUsable(settings: { mic: boolean; micMutedUntil?: number }): boolean {
  return recognitionAvailable() && settings.mic && !(settings.micMutedUntil && settings.micMutedUntil > Date.now());
}

const isEnglish = (ex: Exercise) =>
  (ex.type === "mcq_translate" && ex.direction === "fr-en") || ["word_order", "listening", "fill_blank", "dictation"].includes(ex.type);

export function Session({
  config,
  onExit,
  onDone,
  onNoHearts,
}: {
  config: SessionConfig;
  onExit: () => void;
  onDone: (o: SessionOutcome, seconds: number, cfg: SessionConfig) => void;
  onNoHearts: () => void;
}) {
  const { p, set, today } = useStore();
  const started = useRef(Date.now());
  const [micOk, setMicOk] = useState(() => micUsable(p.settings));
  const lesson = config.lesson;
  const penalty = config.mode === "lesson" && lesson?.kind === "lesson";
  const requeue = !(lesson?.kind === "unit_test" || lesson?.kind === "stage_test");

  const initial = useMemo<Step[]>(() => {
    const steps: Step[] = [];
    if (lesson?.kind === "lesson") {
      lesson.newWords.forEach((_, i) => steps.push({ kind: "word", index: i }));
      if (lesson.grammar) steps.push({ kind: "grammar" });
    }
    let dialogueShown = false;
    let exs = config.exercises;
    if (lesson?.kind === "review") {
      const wrong = (e: Exercise) => Math.max(0, ...(e.wordIds ?? []).map((id) => p.words[id]?.wrong ?? 0));
      exs = [...exs].sort((a, b) => wrong(b) - wrong(a));
    }
    exs.forEach((ex, i) => {
      if (ex.type === "speak" && !micOk) return;
      if (ex.section === "dialogue" && lesson?.dialogue && !dialogueShown) {
        steps.push({ kind: "dialogue" });
        dialogueShown = true;
      }
      steps.push({ kind: "ex", ex, orig: i, retry: false });
    });
    return steps;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [queue, setQueue] = useState<Step[]>(initial);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [checked, setChecked] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [quitOpen, setQuitOpen] = useState(false);
  const firstTry = useRef<Record<number, boolean>>({});
  const scored = useRef<Set<number>>(new Set());
  const words = useRef<Record<string, boolean>>({});
  const speakOk = useRef(0);
  const [hearts, setHearts] = useState(p.hearts);

  const step = queue[pos];
  const exCount = queue.filter((s) => s.kind === "ex").length;
  const exDone = queue.slice(0, pos).filter((s) => s.kind === "ex").length;

  const finish = (failed = false) => {
    stopSpeaking();
    const counted = [...scored.current];
    const correct = counted.filter((i) => firstTry.current[i]).length;
    const seconds = Math.round((Date.now() - started.current) / 1000);
    const outcome = finishSession(
      p,
      { mode: config.mode, lesson, correct, total: counted.length, seconds, words: words.current, speakSuccess: speakOk.current, failed },
      today,
    );
    set(() => outcome.progress);
    if (failed) onNoHearts();
    else {
      sfx.finish();
      onDone(outcome, seconds, config);
    }
  };

  const next = () => {
    setAnswer(null);
    setChecked(false);
    if (pos + 1 >= queue.length) finish();
    else setPos(pos + 1);
  };

  const record = (a: Answer) => {
    if (step?.kind !== "ex") return;
    const { ex, orig, retry } = step;
    if (!retry && !a.unscored) {
      firstTry.current[orig] = a.correct;
      scored.current.add(orig);
    }
    for (const id of ex.wordIds ?? []) {
      const wrongHere = !a.correct || a.wrongWordIds?.includes(id);
      if (ex.type === "match_pairs") words.current[id] = (words.current[id] ?? true) && !a.wrongWordIds?.includes(id);
      else if (!a.unscored) words.current[id] = (words.current[id] ?? true) && !wrongHere;
    }
    if (ex.type === "speak" && a.correct) speakOk.current++;
    setFeedbackMsg(pickMsg(a.correct ? CORRECT_MESSAGES : WRONG_MESSAGES));

    if (a.correct) {
      if (!SELF_CHECKED.has(ex.type)) sfx.success();
      if (p.settings.autoplay && isEnglish(ex) && a.expected) void speak(a.expected, { voiceURI: p.settings.voiceURI });
    } else if (!a.skipped) {
      sfx.error();
      if (a.expected && isEnglish(ex)) void speak(a.expected, { voiceURI: p.settings.voiceURI });
      if (penalty && !a.noPenalty) {
        const h = Math.max(0, hearts - 1);
        setHearts(h);
        set(loseHeart);
      }
      if (requeue && !a.noPenalty) setQueue((q) => [...q, { kind: "ex", ex, orig, retry: true }]);
    }
  };

  const check = () => {
    if (!answer) return;
    record(answer);
    setChecked(true);
  };

  const complete = (a: Answer) => {
    setAnswer(a);
    record(a);
    if (a.skipped) {
      next();
      return;
    }
    setChecked(true);
  };

  const muteMic = () => {
    set((prev) => ({ ...prev, settings: { ...prev.settings, micMutedUntil: Date.now() + 3600_000 } }));
    setMicOk(false);
    const rest = queue.slice(pos + 1).filter((s) => !(s.kind === "ex" && s.ex.type === "speak"));
    const q = [...queue.slice(0, pos), ...rest];
    setQueue(q);
    setAnswer(null);
    setChecked(false);
    if (pos >= q.length) finish();
  };

  const outOfHearts = penalty && hearts <= 0 && checked;

  if (!step) return null;

  return (
    <div className="session">
      <header className="session-top">
        <button className="icon-btn" onClick={() => setQuitOpen(true)} aria-label="Quitter">
          ✕
        </button>
        <ProgressBar value={exDone + (checked ? 1 : 0)} max={exCount} />
        {penalty ? (
          <span className="hearts" aria-label="Cœurs">
            ❤️ {hearts}
          </span>
        ) : (
          <span className="hearts muted">{config.title}</span>
        )}
      </header>

      <main className="session-body" key={pos}>
        {step.kind === "word" && lesson && <WordCard lesson={lesson} index={step.index} />}
        {step.kind === "grammar" && lesson?.grammar && <GrammarView lesson={lesson} />}
        {step.kind === "dialogue" && lesson?.dialogue && <DialogueView lesson={lesson} />}
        {step.kind === "ex" && (
          <ExerciseView ex={step.ex} checked={checked} setAnswer={setAnswer} complete={complete} onMute={muteMic} />
        )}
      </main>

      <footer className={`session-foot ${checked ? (answer?.correct ? "ok" : "ko") : ""}`}>
        {step.kind !== "ex" ? (
          <Button onClick={next}>Continuer</Button>
        ) : checked ? (
          <>
            <div className="feedback">
              <Mascot mood={answer?.correct ? "happy" : "sad"} size={56} items={p.inventory.equipped} />
              <div>
                <p className="feedback-title">{answer?.correct ? feedbackMsg : answer?.noPenalty ? "On réessaiera plus tard." : feedbackMsg}</p>
                {!answer?.correct && answer?.expected && (
                  <p className="feedback-answer">
                    Bonne réponse : <b>{answer.expected}</b>
                  </p>
                )}
                {answer?.note && <p className="feedback-note">{answer.note}</p>}
              </div>
            </div>
            {outOfHearts ? (
              <Button variant="danger" onClick={() => finish(true)}>
                Plus de cœurs…
              </Button>
            ) : (
              <Button variant={answer?.correct ? "success" : "danger"} onClick={next} autoFocus>
                Continuer
              </Button>
            )}
          </>
        ) : SELF_CHECKED.has(step.ex.type) ? (
          <span className="muted small">{step.ex.type === "match_pairs" ? "Touche un mot puis sa traduction" : ""}</span>
        ) : (
          <Button onClick={check} disabled={!answer}>
            Vérifier
          </Button>
        )}
      </footer>

      <Modal open={quitOpen} onClose={() => setQuitOpen(false)} title="Quitter la session ?">
        <Mascot mood="sad" size={90} items={p.inventory.equipped} />
        <p>Ta progression dans cette session sera perdue.</p>
        <div className="col">
          <Button onClick={() => setQuitOpen(false)}>Continuer la session</Button>
          <Button
            variant="ghost"
            onClick={() => {
              stopSpeaking();
              onExit();
            }}
          >
            Quitter
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function WordCard({ lesson, index }: { lesson: Lesson; index: number }) {
  const w = lesson.newWords[index];
  const { p } = useStore();
  useEffect(() => {
    if (!p.settings.autoplay) return;
    const t = setTimeout(() => void speak(w.en, { voiceURI: p.settings.voiceURI }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.id]);
  return (
    <div className="ex">
      <h2 className="ex-title">
        Nouveau mot <span className="muted">({index + 1}/{lesson.newWords.length})</span>
      </h2>
      <div className="word-card">
        {w.emoji && <div className="word-emoji">{w.emoji}</div>}
        <div className="word-en">{w.en}</div>
        <div className="word-fr">{w.fr}</div>
        <SpeakerButtons text={w.en} big />
        {w.note && <p className="word-note">💡 {w.note}</p>}
      </div>
    </div>
  );
}

function GrammarView({ lesson }: { lesson: Lesson }) {
  const g = lesson.grammar!;
  return (
    <div className="ex">
      <h2 className="ex-title">📘 {g.title}</h2>
      <div className="grammar-card">
        <p>{g.explanationFr}</p>
        {g.examples.map((e) => (
          <div key={e.en} className="example">
            <SpeakerButtons text={e.en} />
            <div>
              <div className="example-en">{e.en}</div>
              <div className="example-fr">{e.fr}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DialogueView({ lesson }: { lesson: Lesson }) {
  const d = lesson.dialogue!;
  const { p } = useStore();
  const [showFr, setShowFr] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const speakers = [...new Set(d.lines.map((l) => l.speaker))];
  const playAll = async () => {
    for (let i = 0; i < d.lines.length; i++) {
      setActive(i);
      await speak(d.lines[i].en, { voiceURI: p.settings.voiceURI, second: speakers.indexOf(d.lines[i].speaker) % 2 === 1 });
    }
    setActive(null);
  };
  return (
    <div className="ex">
      <h2 className="ex-title">🎬 Mise en situation : {d.title}</h2>
      <div className="row">
        <Button variant="secondary" onClick={playAll}>
          ▶︎ Écouter le dialogue
        </Button>
        <Button variant="ghost" onClick={() => setShowFr(!showFr)}>
          {showFr ? "Masquer" : "Traduction"}
        </Button>
      </div>
      <div className="dialogue">
        {d.lines.map((l, i) => (
          <div key={i} className={`line ${speakers.indexOf(l.speaker) % 2 ? "right" : "left"} ${active === i ? "active" : ""}`}>
            <span className="speaker-name">{l.speaker}</span>
            <button
              className="line-en"
              onClick={() => void speak(l.en, { voiceURI: p.settings.voiceURI, second: speakers.indexOf(l.speaker) % 2 === 1 })}
            >
              {l.en}
            </button>
            {showFr && <span className="line-fr">{l.fr}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

