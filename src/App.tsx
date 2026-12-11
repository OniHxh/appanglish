import { useState } from "react";
import { Button, Modal } from "./components/ui";
import type { Block, SessionOutcome } from "./lib/game";
import { buildPractice, buildSkill, buildSpaced, skillOfDay, SKILL_LABELS } from "./lib/practice";
import { EndScreen, NoHeartsScreen } from "./screens/End";
import { Home } from "./screens/Home";
import { JournalScreen } from "./screens/Journal";
import { Onboarding } from "./screens/Onboarding";
import { ProfileScreen } from "./screens/Profile";
import { Session, micUsable, type SessionConfig } from "./screens/Session";
import { SettingsScreen } from "./screens/Settings";
import { ShopScreen } from "./screens/Shop";
import { WordsScreen } from "./screens/Words";
import { useStore } from "./store";
import type { Lesson } from "./types";

type Tab = "home" | "words" | "journal" | "shop" | "profile";
type Route =
  | { name: Tab }
  | { name: "settings" }
  | { name: "session"; cfg: SessionConfig; key: number }
  | { name: "end"; outcome: SessionOutcome; seconds: number; cfg: SessionConfig }
  | { name: "nohearts" };

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: "home", icon: "🏠", label: "Parcours" },
  { id: "words", icon: "📚", label: "Mots" },
  { id: "journal", icon: "🎧", label: "Journal" },
  { id: "shop", icon: "💎", label: "Boutique" },
  { id: "profile", icon: "👤", label: "Profil" },
];

export default function App() {
  const { p, today } = useStore();
  const [route, setRoute] = useState<Route>({ name: "home" });
  const [notice, setNotice] = useState<string | null>(null);

  if (!p.onboarded) return <Onboarding />;

  const startLesson = (l: Lesson) =>
    setRoute({ name: "session", key: Date.now(), cfg: { mode: "lesson", lesson: l, exercises: l.exercises, title: l.title } });

  const startBlock = (b: Block) => {
    let cfg: SessionConfig | null = null;
    if (b === "review") {
      const ex = buildSpaced(p, today);
      if (ex.length) cfg = { mode: "spaced", exercises: ex, title: "Révision" };
      else setNotice("Aucun mot à réviser aujourd'hui. Reviens demain !");
    } else if (b === "skill") {
      const kind = skillOfDay(p, today, micUsable(p.settings));
      const ex = buildSkill(p, kind);
      if (ex.length) cfg = { mode: "skill", exercises: ex, title: SKILL_LABELS[kind] };
    } else if (b === "practice") {
      const ex = buildPractice(p, 10);
      if (ex.length) cfg = { mode: "practice", exercises: ex, title: "Entraînement" };
    }
    if (cfg) setRoute({ name: "session", key: Date.now(), cfg });
    else if (b !== "review") setNotice("Termine d'abord ta première leçon pour débloquer ce bloc.");
  };

  if (route.name === "session")
    return (
      <Session
        key={route.key}
        config={route.cfg}
        onExit={() => setRoute({ name: "home" })}
        onDone={(outcome, seconds, cfg) => setRoute({ name: "end", outcome, seconds, cfg })}
        onNoHearts={() => setRoute({ name: "nohearts" })}
      />
    );
  if (route.name === "end") return <EndScreen outcome={route.outcome} seconds={route.seconds} config={route.cfg} onClose={() => setRoute({ name: "home" })} />;
  if (route.name === "nohearts")
    return <NoHeartsScreen onPractice={() => startBlock("practice")} onShop={() => setRoute({ name: "shop" })} onHome={() => setRoute({ name: "home" })} />;
  if (route.name === "settings") return <SettingsScreen onBack={() => setRoute({ name: "home" })} />;

  return (
    <div className="app">
      <div className="app-main">
        {route.name === "home" && <Home onStartLesson={startLesson} onStartBlock={startBlock} onSettings={() => setRoute({ name: "settings" })} />}
        {route.name === "words" && <WordsScreen />}
        {route.name === "journal" && <JournalScreen />}
        {route.name === "shop" && <ShopScreen />}
        {route.name === "profile" && <ProfileScreen />}
      </div>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={route.name === t.id ? "active" : ""} onClick={() => setRoute({ name: t.id })}>
            <span className="tab-icon">{t.icon}</span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>
      <Modal open={!!notice} onClose={() => setNotice(null)}>
        <p>{notice}</p>
        <Button onClick={() => setNotice(null)}>OK</Button>
      </Modal>
    </div>
  );
}
