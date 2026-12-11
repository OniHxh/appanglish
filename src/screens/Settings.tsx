import { useEffect, useRef, useState } from "react";
import { Button, Modal } from "../components/ui";
import { daysBetween, localDate } from "../lib/dates";
import { dayReached } from "../lib/game";
import { defaultProgress, exportJson, parseImport, type GoalMinutes, type Progress, type Settings } from "../lib/progress";
import { loadVoices, recognitionAvailable, speak, usVoices } from "../lib/speech";
import { currentStreak } from "../lib/streak";
import { useStore } from "../store";

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { p, set, replace, today } = useStore();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [importing, setImporting] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadVoices().then((v) => setVoices(usVoices(v)));
  }, []);

  const s = p.settings;
  const upd = (patch: Partial<Settings>) => set((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  const exportOld = !p.lastExport || daysBetween(p.lastExport, today) >= 14;

  const doExport = async () => {
    const name = `appanglish-${localDate()}.json`;
    const json = exportJson(p);
    const file = new File([json], name, { type: "application/json" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Sauvegarde AppAnglish" });
      } else {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
      set((prev) => ({ ...prev, lastExport: today }));
      setMsg("Sauvegarde exportée ✅");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg("L'export n'a pas abouti.");
    }
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    try {
      setImporting(parseImport(await f.text()));
    } catch (e) {
      setError((e as Error).message);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="screen">
      <div className="row">
        <button className="icon-btn" onClick={onBack} aria-label="Retour">
          ‹
        </button>
        <h1>Paramètres</h1>
      </div>

      <section className="card">
        <h2>Objectif quotidien</h2>
        <div className="seg">
          {([30, 45, 60] as GoalMinutes[]).map((m) => (
            <button key={m} className={s.goalMinutes === m ? "active" : ""} onClick={() => upd({ goalMinutes: m })}>
              {m} min
            </button>
          ))}
        </div>
        <p className="small muted">30 min : révision + leçon · 45 min : + compétence du jour · 60 min : + entraînement libre.</p>
        <p className="small muted">Conseil : ajoute 15 à 30 min d'anglais hors appli par jour (séries, podcasts…).</p>
      </section>

      <section className="card">
        <h2>Voix américaine</h2>
        {voices.length ? (
          <select value={s.voiceURI ?? voices[0]?.voiceURI} onChange={(e) => upd({ voiceURI: e.target.value })}>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="small muted">Aucune voix en-US détectée : la voix par défaut sera utilisée.</p>
        )}
        <div className="row">
          <Button variant="secondary" onClick={() => void speak("Hi! I'm Rocky. Let's learn American English!", { voiceURI: s.voiceURI })}>
            🔊 Tester
          </Button>
          <Button variant="ghost" onClick={() => void speak("Hi! I'm Rocky.", { voiceURI: s.voiceURI, slow: true })}>
            🐢 Lent
          </Button>
        </div>
        <Toggle label="Lecture automatique de l'anglais" value={s.autoplay} onChange={(v) => upd({ autoplay: v })} />
        <Toggle label="Sons d'interface" value={s.sounds} onChange={(v) => upd({ sounds: v })} />
        <Toggle
          label={recognitionAvailable() ? "Exercices de prononciation (micro)" : "Micro non disponible sur ce navigateur"}
          value={s.mic && recognitionAvailable()}
          disabled={!recognitionAvailable()}
          onChange={(v) => upd({ mic: v, micMutedUntil: undefined })}
        />
        {s.micMutedUntil && s.micMutedUntil > Date.now() && <p className="small muted">Micro en pause jusqu'à {new Date(s.micMutedUntil).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}.</p>}
      </section>

      <section className="card">
        <h2>Sauvegarde</h2>
        <p className="small muted">
          Ta progression est enregistrée uniquement sur cet appareil. Exporte-la régulièrement (dans Fichiers ou iCloud Drive).
        </p>
        {exportOld && <p className="warn">⚠️ {p.lastExport ? "Aucun export depuis plus de 14 jours." : "Tu n'as encore jamais exporté ta progression."}</p>}
        <div className="col">
          <Button onClick={doExport}>📤 Exporter ma progression</Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            📥 Importer une sauvegarde
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        </div>
        {msg && <p className="toast">{msg}</p>}
        {error && <p className="warn">Import impossible : {error}</p>}
      </section>

      <section className="card">
        <h2>Zone sensible</h2>
        <Button variant="danger" onClick={() => setResetStep(1)}>
          Réinitialiser toute la progression
        </Button>
      </section>

      <p className="small muted center">
        AppAnglish · fonctionne hors ligne · aucune donnée envoyée sur Internet
      </p>

      <Modal open={!!importing} onClose={() => setImporting(null)} title="Importer cette sauvegarde ?">
        {importing && (
          <>
            <ul>
              <li>XP : {importing.xp}</li>
              <li>Série : {currentStreak(importing.streak, today)} jour(s)</li>
              <li>Jour atteint : {dayReached(importing)}</li>
              <li>Mots appris : {Object.keys(importing.words).length}</li>
            </ul>
            <p className="warn">Ta progression actuelle sur cet appareil sera remplacée.</p>
            <div className="col">
              <Button
                onClick={() => {
                  replace(importing);
                  setImporting(null);
                  setMsg("Sauvegarde importée ✅");
                }}
              >
                Remplacer ma progression
              </Button>
              <Button variant="ghost" onClick={() => setImporting(null)}>
                Annuler
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={resetStep > 0} onClose={() => setResetStep(0)} title={resetStep === 1 ? "Tout effacer ?" : "Vraiment sûr ?"}>
        <p>{resetStep === 1 ? "XP, série, mots, badges : tout sera supprimé de cet appareil." : "Cette action est définitive. Pense à exporter avant si tu veux garder une copie."}</p>
        <div className="col">
          <Button
            variant="danger"
            onClick={() => {
              if (resetStep === 1) setResetStep(2);
              else {
                replace(defaultProgress(today));
                setResetStep(0);
              }
            }}
          >
            {resetStep === 1 ? "Oui, effacer" : "Effacer définitivement"}
          </Button>
          <Button variant="ghost" onClick={() => setResetStep(0)}>
            Annuler
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Toggle({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className={`toggle ${disabled ? "disabled" : ""}`}>
      <span>{label}</span>
      <input type="checkbox" checked={value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden="true" />
    </label>
  );
}
