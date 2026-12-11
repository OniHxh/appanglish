import { useState } from "react";
import { Mascot } from "../components/Mascot";
import { Button } from "../components/ui";
import type { GoalMinutes } from "../lib/progress";
import { sfx } from "../lib/sfx";
import { loadVoices, speak } from "../lib/speech";
import { useStore } from "../store";

export function Onboarding() {
  const { set } = useStore();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<GoalMinutes>(45);
  const [heard, setHeard] = useState(false);
  const finish = () => set((p) => ({ ...p, onboarded: true, settings: { ...p.settings, goalMinutes: goal } }));
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone;

  const steps = [
    <>
      <Mascot mood="excited" size={170} className="bounce" />
      <h1>Hi! I'm Rocky.</h1>
      <p>
        Je suis un raton laveur voyageur, et je vais t'accompagner de zéro jusqu'au niveau <b>B1</b> en anglais <b>américain</b>, en
        360 jours.
      </p>
      <Button onClick={() => setStep(1)}>Let's go!</Button>
    </>,
    <>
      <Mascot mood="encouraging" size={120} />
      <h1>Ton objectif quotidien</h1>
      <p>Combien de temps par jour ?</p>
      <div className="col">
        {([
          [30, "Tranquille", "Révision + leçon"],
          [45, "Sérieux", "+ écoute, prononciation, dialogues"],
          [60, "Intense", "+ entraînement libre"],
        ] as [GoalMinutes, string, string][]).map(([m, t, d]) => (
          <button key={m} className={`goal-choice ${goal === m ? "selected" : ""}`} onClick={() => setGoal(m)}>
            <b>
              {m} min · {t}
            </b>
            <span>{d}</span>
          </button>
        ))}
      </div>
      <Button onClick={() => setStep(2)}>Continuer</Button>
    </>,
    <>
      <Mascot mood="happy" size={110} />
      <h1>Les règles du voyage</h1>
      <ul className="rules">
        <li>❤️ <b>5 cœurs</b> : une erreur dans une leçon nouvelle coûte un cœur. Un entraînement en rend un.</li>
        <li>🔥 <b>La série</b> : termine ta séance chaque jour pour la faire grandir.</li>
        <li>💎 <b>Les gemmes</b> : gagne-les en leçon, dépense-les en boutique (gel de série, tenues).</li>
        <li>🔁 <b>La révision espacée</b> : les mots reviennent juste avant que tu les oublies.</li>
      </ul>
      <p className="small muted">
        Soyons honnêtes : B1 demande 350 à 400 heures. L'appli en apporte 180 à 360 ; complète avec des séries, podcasts et
        conversations, et note-les dans le journal.
      </p>
      <Button onClick={() => setStep(3)}>Compris</Button>
    </>,
    <>
      <Mascot mood={heard ? "happy" : "neutral"} size={120} />
      <h1>Test du son</h1>
      <p>Monte le volume (et vérifie que le mode silencieux est coupé sur iPhone).</p>
      <Button
        variant="secondary"
        onClick={async () => {
          sfx.unlock();
          await loadVoices();
          await speak("Hello! Nice to meet you!");
          setHeard(true);
        }}
      >
        🔊 Écouter Rocky
      </Button>
      <Button onClick={() => setStep(4)} disabled={!heard}>
        J'ai entendu !
      </Button>
      {!heard && (
        <button className="link" onClick={() => setStep(4)}>
          Passer
        </button>
      )}
    </>,
    <>
      <Mascot mood="encouraging" size={110} />
      <h1>Installe l'appli</h1>
      {standalone ? (
        <p>C'est déjà fait, parfait ! 🎉</p>
      ) : isIOS ? (
        <ol className="rules">
          <li>
            Dans Safari, touche le bouton <b>Partager</b> <span className="ios-icon">⬆︎</span> en bas de l'écran.
          </li>
          <li>
            Choisis <b>« Sur l'écran d'accueil »</b> <span className="ios-icon">＋</span>.
          </li>
          <li>
            Touche <b>Ajouter</b>. L'appli fonctionnera même hors ligne.
          </li>
        </ol>
      ) : (
        <p>Sur iPhone : Safari → Partager → « Sur l'écran d'accueil ». Sur Mac : menu Fichier → « Ajouter au Dock » (Safari) ou icône d'installation (Chrome).</p>
      )}
      <Button onClick={finish}>C'est parti !</Button>
    </>,
  ];

  return (
    <div className="screen onboarding">
      <div className="dots">
        {steps.map((_, i) => (
          <span key={i} className={i === step ? "on" : ""} />
        ))}
      </div>
      <div className="onb-body">{steps[step]}</div>
    </div>
  );
}
