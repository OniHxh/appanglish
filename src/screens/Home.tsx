// Accueil : barre de stats, Rocky, séance du jour, parcours.
import { useMemo, useState } from "react";
import { LESSON_BY_DAY, UNITS } from "../content/index";
import { STAGES, UNIT_PLAN } from "../content/plan";
import { MascotBubble } from "../components/Mascot";
import { Button, Modal, ProgressBar, TopStats, formatMinutes } from "../components/ui";
import { BLOCK_LABELS, canStart, day, goalReached, isBlockDone, nextLesson, plannedBlocks, type Block } from "../lib/game";
import { dueWords } from "../lib/leitner";
import { HOME_MESSAGES, pickMsg } from "../lib/mascot-messages";
import { MAX_NEW_LESSONS_PER_DAY } from "../lib/progress";
import { SKILL_LABELS, skillOfDay } from "../lib/practice";
import { useStore } from "../store";
import type { Lesson } from "../types";
import { micUsable } from "./Session";

const LOCK_TEXT = {
  locked: "Termine d'abord l'étape précédente.",
  "daily-limit": `Tu as déjà fait ${MAX_NEW_LESSONS_PER_DAY} leçons nouvelles aujourd'hui. Reviens demain : ta mémoire a besoin de dormir dessus ! Tu peux t'entraîner en attendant.`,
  "no-hearts": "Plus de cœurs ! Fais un entraînement pour en regagner un.",
} as const;

export function Home({
  onStartLesson,
  onStartBlock,
  onSettings,
}: {
  onStartLesson: (l: Lesson) => void;
  onStartBlock: (b: Block) => void;
  onSettings: () => void;
}) {
  const { p, today } = useStore();
  const [msg] = useState(() => pickMsg(HOME_MESSAGES));
  const [selected, setSelected] = useState<Lesson | null>(null);
  const [stage, setStage] = useState<1 | 2 | 3>(() => (nextLesson(p)?.day ?? 1) > 180 ? 3 : (nextLesson(p)?.day ?? 1) > 90 ? 2 : 1);
  const blocks = plannedBlocks(p.settings.goalMinutes);
  const done = blocks.filter((b) => isBlockDone(p, b, today)).length;
  const goal = goalReached(p, today);
  const due = dueWords(p.words, today).length;
  const d = day(p, today);
  const next = nextLesson(p);
  const skill = skillOfDay(p, today, micUsable(p.settings));
  const idle = !d.seconds && !d.blocks.length && new Date().getHours() >= 20;

  const blockSub = (b: Block) => {
    if (b === "review") return due ? `${due} mot${due > 1 ? "s" : ""} à réviser` : "Rien à réviser aujourd'hui";
    if (b === "lesson") return next ? `Jour ${next.day} · ${next.title}` : "Parcours disponible terminé 🎉";
    if (b === "skill") return SKILL_LABELS[skill];
    return "Exercices mélangés, priorité aux erreurs";
  };

  const firstUndone = blocks.find((b) => !isBlockDone(p, b, today));

  return (
    <div className="screen home">
      <header className="home-top">
        <TopStats />
        <button className="icon-btn" onClick={onSettings} aria-label="Paramètres">
          ⚙️
        </button>
      </header>

      <MascotBubble
        text={goal ? "Séance du jour terminée ! Awesome! 🎉" : idle ? "Il est tard… mais il reste du temps pour ta série !" : msg}
        mood={goal ? "excited" : idle ? "sleeping" : "neutral"}
        items={p.inventory.equipped}
      />

      <section className="card today">
        <div className="today-head">
          <h2>Séance du jour</h2>
          <span className="muted">
            {formatMinutes(d.seconds)} / {p.settings.goalMinutes} min
          </span>
        </div>
        <ProgressBar value={done} max={blocks.length} color={goal ? "var(--green)" : undefined} />
        <ul className="blocks">
          {blocks.map((b) => {
            const ok = isBlockDone(p, b, today);
            const disabled = (b === "review" && !due) || (b === "lesson" && !next);
            return (
              <li key={b} className={`block ${ok ? "done" : ""} ${b === firstUndone ? "current" : ""}`}>
                <span className="block-icon">{ok ? "✅" : BLOCK_LABELS[b].icon}</span>
                <div className="block-text">
                  <b>{BLOCK_LABELS[b].title}</b>
                  <span className="muted small">
                    {blockSub(b)} · {BLOCK_LABELS[b].minutes}
                  </span>
                </div>
                {!(ok && (b === "lesson" || disabled)) && (
                  <Button
                    variant={b === firstUndone ? "primary" : "secondary"}
                    className="small-btn"
                    disabled={disabled}
                    onClick={() => (b === "lesson" && next ? setSelected(next) : onStartBlock(b))}
                  >
                    {ok ? "Refaire" : "Go"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        {goal && next && d.newLessons < MAX_NEW_LESSONS_PER_DAY && (
          <Button variant="success" onClick={() => setSelected(next)}>
            ➕ Encore une leçon
          </Button>
        )}
      </section>

      <div className="stage-tabs" role="tablist">
        {STAGES.map((s) => (
          <button key={s.stage} role="tab" aria-selected={stage === s.stage} className={stage === s.stage ? "active" : ""} onClick={() => setStage(s.stage)}>
            {s.label}
          </button>
        ))}
      </div>

      <Path stage={stage} onSelect={setSelected} />

      <LessonModal lesson={selected} onClose={() => setSelected(null)} onStart={onStartLesson} onPractice={() => onStartBlock("practice")} />
    </div>
  );
}

function Path({ stage, onSelect }: { stage: 1 | 2 | 3; onSelect: (l: Lesson) => void }) {
  const { p, today } = useStore();
  const units = UNIT_PLAN.filter((u) => u.stage === stage);
  const nextDay = nextLesson(p)?.day;
  const built = useMemo(() => new Set(UNITS.map((u) => u.number)), []);
  return (
    <div className="path">
      {units.map((u) => (
        <section key={u.number} className="unit" style={{ ["--unit" as string]: u.color }}>
          <header className="unit-head">
            <span className="unit-emoji">{u.emoji}</span>
            <div>
              <div className="unit-num">Unité {u.number}</div>
              <div className="unit-title">
                {u.title} <span className="unit-theme">· {u.themeFr}</span>
              </div>
            </div>
          </header>
          {!built.has(u.number) ? (
            <p className="unit-soon">🚧 Contenu à venir</p>
          ) : (
            <div className="nodes">
              {Array.from({ length: 10 }, (_, i) => (u.number - 1) * 10 + i + 1).map((dayN, i) => {
                const l = LESSON_BY_DAY[dayN];
                if (!l) return null;
                const doneL = !!p.lessons[l.id];
                const lock = canStart(p, l, today);
                const state = doneL ? "done" : dayN === nextDay ? "current" : lock === "locked" ? "locked" : "open";
                const icon = l.kind === "unit_test" ? "🏆" : l.kind === "review" ? "🔁" : doneL ? "⭐" : state === "locked" ? "🔒" : "📘";
                const offset = [0, 40, 60, 40, 0, -40, -60, -40, 0, 40][i];
                return (
                  <button
                    key={dayN}
                    className={`node ${state} ${l.kind}`}
                    style={{ transform: `translateX(${offset}px)` }}
                    onClick={() => onSelect(l)}
                    aria-label={`Jour ${dayN} : ${l.title}`}
                  >
                    <span>{icon}</span>
                    <small>{dayN}</small>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

function LessonModal({
  lesson,
  onClose,
  onStart,
  onPractice,
}: {
  lesson: Lesson | null;
  onClose: () => void;
  onStart: (l: Lesson) => void;
  onPractice: () => void;
}) {
  const { p, today } = useStore();
  if (!lesson) return null;
  const lock = canStart(p, lesson, today);
  const rec = p.lessons[lesson.id];
  const kindLabel = { lesson: "Leçon", review: "Révision", unit_test: "Test d'unité", stage_test: "Test de fin d'étape" }[lesson.kind];
  return (
    <Modal open onClose={onClose} title={`Jour ${lesson.day} · ${lesson.title}`}>
      <p className="muted">
        {kindLabel}
        {lesson.newWords.length ? ` · ${lesson.newWords.length} nouveaux mots` : ""}
        {lesson.kind === "unit_test" ? " · 20 questions, sans perte de cœur, réussite à 70 %" : ""}
        {lesson.kind === "review" ? " · sans perte de cœur" : ""}
      </p>
      {lesson.newWords.length > 0 && (
        <p className="word-preview">{lesson.newWords.map((w) => w.en).join(" · ")}</p>
      )}
      {rec && (
        <p>
          Déjà fait · meilleur score {rec.bestScore} %{lesson.kind === "unit_test" && rec.bestScore < 70 ? " · ⚠️ test à repasser" : ""}
        </p>
      )}
      {lock ? (
        <>
          <p className="warn">{LOCK_TEXT[lock]}</p>
          {lock !== "locked" && (
            <Button
              variant="secondary"
              onClick={() => {
                onClose();
                onPractice();
              }}
            >
              💪 S'entraîner
            </Button>
          )}
        </>
      ) : (
        <Button
          onClick={() => {
            onClose();
            onStart(lesson);
          }}
        >
          {rec ? "Refaire (5 XP)" : "Commencer"}
        </Button>
      )}
    </Modal>
  );
}
