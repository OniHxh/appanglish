import { useMemo, useState } from "react";
import { UNITS, WORD_BY_ID } from "../content/index";
import { MiniSpeaker } from "../components/ui";
import { mastery } from "../lib/leitner";
import { useStore } from "../store";

export function WordsScreen() {
  const { p } = useStore();
  const [q, setQ] = useState("");
  const [unit, setUnit] = useState<number | "all">("all");
  const unitOf = useMemo(() => {
    const m: Record<string, number> = {};
    for (const u of UNITS) for (const l of u.lessons) for (const w of l.newWords) m[w.id] = u.number;
    return m;
  }, []);
  const list = Object.keys(p.words)
    .map((id) => WORD_BY_ID[id])
    .filter(Boolean)
    .filter((w) => unit === "all" || unitOf[w.id] === unit)
    .filter((w) => !q || `${w.en} ${w.fr}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.en.localeCompare(b.en));

  return (
    <div className="screen">
      <h1>Mes mots</h1>
      <p className="muted">{Object.keys(p.words).length} mots et expressions appris</p>
      <div className="filters">
        <input className="search" type="search" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={unit} onChange={(e) => setUnit(e.target.value === "all" ? "all" : Number(e.target.value))}>
          <option value="all">Toutes les unités</option>
          {UNITS.map((u) => (
            <option key={u.number} value={u.number}>
              Unité {u.number}
            </option>
          ))}
        </select>
      </div>
      {list.length === 0 ? (
        <p className="empty">Aucun mot pour l'instant. Termine une leçon pour remplir ton carnet !</p>
      ) : (
        <ul className="word-list">
          {list.map((w) => {
            const m = mastery(p.words[w.id]);
            return (
              <li key={w.id}>
                <MiniSpeaker text={w.en} />
                <div className="wl-text">
                  <b>{w.en}</b>
                  <span className="muted">{w.fr}</span>
                </div>
                <div className="mastery" aria-label={`Maîtrise ${m}/5`}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <span key={i} className={i <= m ? "on" : ""} />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
