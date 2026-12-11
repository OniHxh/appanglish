import { Mascot } from "../components/Mascot";
import { Button, Confetti, formatMinutes } from "../components/ui";
import type { SessionOutcome } from "../lib/game";
import { currentStreak } from "../lib/streak";
import { useStore } from "../store";
import type { SessionConfig } from "./Session";

export function EndScreen({ outcome, seconds, config, onClose }: { outcome: SessionOutcome; seconds: number; config: SessionConfig; onClose: () => void }) {
  const { p, today } = useStore();
  const isTest = config.lesson?.kind === "unit_test" || config.lesson?.kind === "stage_test";
  const passed = outcome.score >= 70;
  const great = isTest ? passed : outcome.score >= 80;
  return (
    <div className="screen end">
      {great && <Confetti />}
      <Mascot mood={great ? "excited" : "encouraging"} size={150} items={p.inventory.equipped} className="bounce" />
      <h1>{isTest ? (passed ? "Test réussi !" : "Test à retenter") : outcome.score === 100 ? "Sans faute !" : "Session terminée !"}</h1>
      {isTest && !passed && <p className="muted">Il faut 70 % pour le badge. L'unité suivante est quand même débloquée.</p>}
      <div className="end-stats">
        <div className="end-stat xp">
          <span>XP</span>
          <b>+{outcome.xp}</b>
        </div>
        <div className="end-stat acc">
          <span>Précision</span>
          <b>{outcome.score} %</b>
        </div>
        <div className="end-stat time">
          <span>Temps</span>
          <b>{formatMinutes(seconds)}</b>
        </div>
      </div>
      <div className="end-extra">
        {outcome.gems > 0 && <p>💎 +{outcome.gems} gemmes</p>}
        {outcome.hearts > 0 && <p>❤️ +{outcome.hearts} cœur</p>}
        <p>🔥 Série : {currentStreak(p.streak, today)} jour(s)</p>
        {outcome.goalJustReached && <p className="highlight">🎯 Objectif du jour atteint !</p>}
        {outcome.levelUp && <p className="highlight">⬆️ Niveau {outcome.levelUp} atteint !</p>}
        {outcome.newBadges.map((b) => (
          <p key={b.id} className="highlight">
            {b.icon} Nouveau badge : {b.title}
            {b.gems ? ` (+${b.gems} 💎)` : ""}
          </p>
        ))}
      </div>
      <Button onClick={onClose}>Continuer</Button>
    </div>
  );
}

export function NoHeartsScreen({ onPractice, onShop, onHome }: { onPractice: () => void; onShop: () => void; onHome: () => void }) {
  const { p } = useStore();
  return (
    <div className="screen end">
      <Mascot mood="sad" size={140} items={p.inventory.equipped} />
      <h1>Plus de cœurs</h1>
      <p>La leçon s'arrête là. Pas de panique : chaque entraînement terminé rend un cœur.</p>
      <div className="col">
        <Button onClick={onPractice}>💪 Réviser pour regagner des cœurs</Button>
        <Button variant="secondary" onClick={onShop}>
          💎 Boutique ({p.gems} gemmes)
        </Button>
        <Button variant="ghost" onClick={onHome}>
          Retour à l'accueil
        </Button>
      </div>
    </div>
  );
}
