// Sons d'interface générés avec Web Audio (aucun fichier sous licence).
let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundsEnabled(on: boolean) {
  enabled = on;
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const C = window.AudioContext ?? (window as any).webkitAudioContext;
  if (!C) return null;
  ctx ??= new C();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.18) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t = a.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  success() {
    if (!enabled) return;
    tone(660, 0, 0.12, "triangle");
    tone(990, 0.09, 0.22, "triangle");
  },
  error() {
    if (!enabled) return;
    tone(220, 0, 0.18, "square", 0.08);
    tone(165, 0.14, 0.26, "square", 0.08);
  },
  finish() {
    if (!enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.25, "triangle"));
  },
  tap() {
    if (!enabled) return;
    tone(880, 0, 0.05, "sine", 0.06);
  },
  unlock() {
    audio();
  },
};
