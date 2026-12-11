import { useState } from "react";
import { Button, ProgressBar, formatMinutes } from "../components/ui";
import { addDays } from "../lib/dates";
import { day, logJournal, totalJournalMinutes, totalSeconds } from "../lib/game";
import { useStore } from "../store";

const ACTIVITIES = [
  { id: "series", label: "Série / film en VO", icon: "🎬" },
  { id: "video", label: "Vidéo YouTube", icon: "📺" },
  { id: "podcast", label: "Podcast", icon: "🎧" },
  { id: "music", label: "Musique avec paroles", icon: "🎵" },
  { id: "talk", label: "Conversation", icon: "🗣️" },
  { id: "reading", label: "Lecture", icon: "📖" },
];
const DURATIONS = [5, 10, 15, 30, 45, 60];

export function JournalScreen() {
  const { p, set, today } = useStore();
  const [activity, setActivity] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const weekStart = addDays(today, -6);
  const week = p.journal.filter((j) => j.date >= weekStart).reduce((s, j) => s + j.minutes, 0);
  const total = totalJournalMinutes(p);
  const allH = (totalSeconds(p) / 60 + total) / 60;
  const label = (id: string) => ACTIVITIES.find((a) => a.id === id);

  return (
    <div className="screen">
      <h1>Journal hors appli</h1>
      <p className="muted">
        Regarder, écouter, parler : l'exposition à l'anglais en dehors de l'appli est indispensable pour viser B1. Objectif suggéré : 15 à
        30 min par jour, en plus de ta séance.
      </p>

      <section className="card">
        <h2>J'ai fait de l'anglais ailleurs</h2>
        <div className="chips">
          {ACTIVITIES.map((a) => (
            <button key={a.id} className={`token ${activity === a.id ? "selected" : ""}`} onClick={() => setActivity(a.id)}>
              {a.icon} {a.label}
            </button>
          ))}
        </div>
        <div className="chips">
          {DURATIONS.map((m) => (
            <button key={m} className={`token ${minutes === m ? "selected" : ""}`} onClick={() => setMinutes(m)}>
              {m} min
            </button>
          ))}
        </div>
        <Button
          disabled={!activity || !minutes}
          onClick={() => {
            const r = logJournal(p, activity!, minutes!, today);
            set(() => r.progress);
            setMsg(`Enregistré ! ${r.xp ? `+${r.xp} XP` : "(plafond d'XP du jour atteint)"}`);
            setActivity(null);
            setMinutes(null);
          }}
        >
          Enregistrer
        </Button>
        {msg && <p className="toast">{msg}</p>}
        <p className="small muted">1 XP par 5 min (15 XP max. par jour). Ne remplace pas la séance du jour pour la série.</p>
      </section>

      <div className="grid-stats">
        <div className="gs">
          <b>{formatMinutes(day(p, today).journalMinutes * 60)}</b>
          <span>aujourd'hui</span>
        </div>
        <div className="gs">
          <b>{formatMinutes(week * 60)}</b>
          <span>7 derniers jours</span>
        </div>
        <div className="gs">
          <b>{formatMinutes(total * 60)}</b>
          <span>au total</span>
        </div>
      </div>

      <section className="card">
        <h2>Total d'anglais (appli + hors appli)</h2>
        <ProgressBar value={allH} max={375} color="var(--blue)" />
        <p className="small">{allH.toFixed(1)} h sur le repère de 350–400 h pour B1</p>
      </section>

      {p.journal.length > 0 && (
        <section className="card">
          <h2>Dernières activités</h2>
          <ul className="journal-list">
            {[...p.journal]
              .reverse()
              .slice(0, 15)
              .map((j, i) => (
                <li key={i}>
                  <span>
                    {label(j.activity)?.icon} {label(j.activity)?.label ?? j.activity}
                  </span>
                  <span className="muted">
                    {j.minutes} min · {j.date.split("-").reverse().join("/")}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
