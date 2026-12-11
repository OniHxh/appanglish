import { useState } from "react";
import { BADGES } from "../lib/badges";
import { addDays, localDate, parseLocal } from "../lib/dates";
import { totalJournalMinutes, totalSeconds } from "../lib/game";
import { currentStreak } from "../lib/streak";
import { levelProgress } from "../lib/xp";
import { Mascot } from "../components/Mascot";
import { ProgressBar, formatMinutes } from "../components/ui";
import { useStore } from "../store";

export function ProfileScreen() {
  const { p, today } = useStore();
  const lv = levelProgress(p.xp);
  const appS = totalSeconds(p);
  const outM = totalJournalMinutes(p);
  const totalH = (appS / 60 + outM) / 60;
  return (
    <div className="screen">
      <div className="profile-head">
        <Mascot mood="happy" size={90} items={p.inventory.equipped} />
        <div>
          <h1>Niveau {lv.level}</h1>
          <p className="muted">{p.xp} XP au total</p>
          <ProgressBar value={lv.into} max={lv.needed} color="var(--yellow)" />
          <p className="small muted">
            {lv.into}/{lv.needed} XP vers le niveau {lv.level + 1}
          </p>
        </div>
      </div>

      <div className="grid-stats">
        <div className="gs">
          <b>🔥 {currentStreak(p.streak, today)}</b>
          <span>série actuelle</span>
        </div>
        <div className="gs">
          <b>🏅 {p.streak.best}</b>
          <span>record</span>
        </div>
        <div className="gs">
          <b>📚 {Object.keys(p.words).length}</b>
          <span>mots appris</span>
        </div>
        <div className="gs">
          <b>✅ {Object.keys(p.lessons).length}</b>
          <span>étapes terminées</span>
        </div>
        <div className="gs">
          <b>⏱️ {formatMinutes(appS)}</b>
          <span>dans l'appli</span>
        </div>
        <div className="gs">
          <b>🧊 {p.streak.freezes}</b>
          <span>gels de série</span>
        </div>
      </div>

      <section className="card">
        <h2>Heures d'anglais vers B1</h2>
        <p className="small muted">Appli + hors appli. Repère : 350 à 400 heures pour atteindre B1.</p>
        <ProgressBar value={totalH} max={375} color="var(--blue)" />
        <p className="small">
          {totalH.toFixed(1)} h sur ~375 h · dont {formatMinutes(outM * 60)} hors appli
        </p>
      </section>

      <Calendar />

      <section className="card">
        <h2>Badges</h2>
        <div className="badges">
          {BADGES.map((b) => (
            <div key={b.id} className={`badge ${p.badges[b.id] ? "got" : ""}`} title={b.desc}>
              <span className="badge-icon">{b.icon}</span>
              <span className="badge-title">{b.title}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Calendar() {
  const { p } = useStore();
  const [offset, setOffset] = useState(0);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1, 12);
  const firstStr = localDate(first);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // lundi en premier
  const goals = new Set(p.streak.goalDays);
  const frozen = new Set(p.streak.frozenDays);
  const label = first.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const today = localDate();
  return (
    <section className="card">
      <div className="cal-head">
        <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label="Mois précédent">
          ‹
        </button>
        <h2>{label}</h2>
        <button className="icon-btn" onClick={() => setOffset(offset + 1)} disabled={offset >= 0} aria-label="Mois suivant">
          ›
        </button>
      </div>
      <div className="calendar">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <span key={i} className="cal-dow">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const d = addDays(firstStr, i);
          return (
            <span key={d} className={`cal-day ${goals.has(d) ? "goal" : ""} ${frozen.has(d) ? "frozen" : ""} ${d === today ? "today" : ""}`}>
              {frozen.has(d) ? "🧊" : parseLocal(d).getDate()}
            </span>
          );
        })}
      </div>
    </section>
  );
}
