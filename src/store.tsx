// État global : progression persistée en localStorage.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { localDate } from "./lib/dates";
import { addActiveSeconds, startOfDay } from "./lib/game";
import { load, save, type Progress } from "./lib/progress";
import { setSoundsEnabled } from "./lib/sfx";

type Store = {
  p: Progress;
  today: string;
  set: (fn: (p: Progress) => Progress) => void;
  replace: (p: Progress) => void;
};

const Ctx = createContext<Store | null>(null);

const IDLE_MS = 2 * 60 * 1000;
const TICK_MS = 5000;

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [today, setToday] = useState(localDate());
  const [p, setP] = useState<Progress>(() => startOfDay(load(), localDate()));
  const lastInteraction = useRef(Date.now());
  const pending = useRef(0);

  const set = useCallback((fn: (p: Progress) => Progress) => setP((prev) => fn(prev)), []);
  const replace = useCallback((next: Progress) => setP(next), []);

  useEffect(() => save(p), [p]);
  useEffect(() => setSoundsEnabled(p.settings.sounds), [p.settings.sounds]);

  // Temps actif : pause après 2 min sans interaction ; changement de jour détecté.
  useEffect(() => {
    const touch = () => (lastInteraction.current = Date.now());
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const id = setInterval(() => {
      const d = localDate();
      if (d !== today) {
        setToday(d);
        setP((prev) => startOfDay(prev, d));
      }
      if (document.visibilityState === "visible" && Date.now() - lastInteraction.current < IDLE_MS) {
        pending.current += TICK_MS / 1000;
      }
      if (pending.current >= 15) {
        const s = pending.current;
        pending.current = 0;
        setP((prev) => addActiveSeconds(prev, s, d));
      }
    }, TICK_MS);
    return () => {
      clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, touch));
    };
  }, [today]);

  return <Ctx.Provider value={{ p, today, set, replace }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore hors du ProgressProvider");
  return s;
}
