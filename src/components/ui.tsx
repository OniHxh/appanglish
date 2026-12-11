import { useState, type ReactNode } from "react";
import { MAX_HEARTS } from "../lib/progress";
import { speak, type SpeakOptions } from "../lib/speech";
import { currentStreak } from "../lib/streak";
import { useStore } from "../store";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" | "success" }) {
  return (
    <button className={`btn btn-${variant} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function Modal({ open, onClose, children, title }: { open: boolean; onClose?: () => void; children: ReactNode; title?: string }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="modal-title">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

export function ProgressBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="pbar" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div className="pbar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Stat({ icon, value, label, tone }: { icon: string; value: ReactNode; label: string; tone?: string }) {
  return (
    <div className={`stat ${tone ?? ""}`} aria-label={label} title={label}>
      <span className="stat-icon">{icon}</span>
      <span className="stat-value">{value}</span>
    </div>
  );
}

export function TopStats() {
  const { p, today } = useStore();
  const streak = currentStreak(p.streak, today);
  const doneToday = p.streak.goalDays.includes(today);
  return (
    <div className="top-stats">
      <Stat icon="🔥" value={streak} label="Série" tone={doneToday ? "on" : "off"} />
      <Stat icon="💎" value={p.gems} label="Gemmes" />
      <Stat icon="❤️" value={`${p.hearts}/${MAX_HEARTS}`} label="Cœurs" />
    </div>
  );
}

/** Boutons d'écoute : vitesse normale + lente (tortue). */
export function SpeakerButtons({ text, big = false, opts }: { text: string; big?: boolean; opts?: SpeakOptions }) {
  const { p } = useStore();
  const [playing, setPlaying] = useState(false);
  const play = async (slow: boolean) => {
    setPlaying(true);
    await speak(text, { ...opts, slow, voiceURI: p.settings.voiceURI });
    setPlaying(false);
  };
  return (
    <div className={`speakers ${big ? "big" : ""}`}>
      <button className={`speaker ${playing ? "playing" : ""}`} onClick={() => play(false)} aria-label="Écouter">
        🔊
      </button>
      <button className="speaker slow" onClick={() => play(true)} aria-label="Écouter lentement">
        🐢
      </button>
    </div>
  );
}

export function MiniSpeaker({ text }: { text: string }) {
  const { p } = useStore();
  return (
    <button
      className="mini-speaker"
      aria-label={`Écouter ${text}`}
      onClick={(e) => {
        e.stopPropagation();
        void speak(text, { voiceURI: p.settings.voiceURI });
      }}
    >
      🔊
    </button>
  );
}

export function Confetti() {
  const pieces = Array.from({ length: 36 }, (_, i) => i);
  const colors = ["#FF7A45", "#2BB673", "#3D8BFD", "#F5B400", "#E8508A", "#8A5CF6"];
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 9) * 0.08}s`,
            transform: `rotate(${i * 23}deg)`,
          }}
        />
      ))}
    </div>
  );
}

export function formatMinutes(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}
