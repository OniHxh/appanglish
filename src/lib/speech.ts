// Synthèse vocale en-US (§8) et reconnaissance vocale (§7).

const NOVELTY = /bonnes nouvelles|mauvaises nouvelles|bouffon|bulles|cloches|murmure|orgue|trino|violoncelle|hyst[ée]rique|albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|zarvox|whisper|trinoids|jester|organ|superstar|good news|hysterical|junior|ralph|kathy|fred|deranged|pipe|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
const PREFERRED = [/samantha/i, /ava/i, /allison/i, /susan/i, /alex\b/i, /google us english/i, /aria/i, /jenny/i, /zira/i];

let voicesCache: SpeechSynthesisVoice[] = [];

export function ttsAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!ttsAvailable()) return Promise.resolve([]);
  const read = () => speechSynthesis.getVoices();
  const now = read();
  if (now.length) {
    voicesCache = now;
    return Promise.resolve(now);
  }
  return new Promise((resolve) => {
    const done = () => {
      voicesCache = read();
      resolve(voicesCache);
    };
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

/** Voix en-US utilisables, les meilleures d'abord. */
export function usVoices(all: SpeechSynthesisVoice[] = voicesCache): SpeechSynthesisVoice[] {
  const us = all.filter((v) => v.lang.replace("_", "-").toLowerCase() === "en-us" && !NOVELTY.test(`${v.name} ${v.voiceURI}`));
  const score = (v: SpeechSynthesisVoice) => {
    const i = PREFERRED.findIndex((re) => re.test(v.name));
    const quality = /premium|enhanced|natural|neural/i.test(v.name) ? -10 : 0;
    return (i === -1 ? 50 : i) + quality + (v.localService ? 0 : 5);
  };
  return [...us].sort((a, b) => score(a) - score(b));
}

export function pickVoice(uri?: string): SpeechSynthesisVoice | undefined {
  const list = usVoices();
  return list.find((v) => v.voiceURI === uri) ?? list[0];
}

/** Deuxième voix pour les dialogues (différente de la première si possible). */
export function secondVoice(uri?: string): SpeechSynthesisVoice | undefined {
  const first = pickVoice(uri);
  return usVoices().find((v) => v !== first) ?? first;
}

export type SpeakOptions = { slow?: boolean; voiceURI?: string; second?: boolean };

export function speak(text: string, opts: SpeakOptions = {}): Promise<void> {
  if (!ttsAvailable()) return Promise.resolve();
  speechSynthesis.cancel();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    const v = opts.second ? secondVoice(opts.voiceURI) : pickVoice(opts.voiceURI);
    if (v) u.voice = v;
    u.rate = opts.slow ? 0.6 : 0.95;
    // Une seule voix disponible : on change la hauteur pour distinguer les interlocuteurs.
    if (opts.second && v === pickVoice(opts.voiceURI)) u.pitch = 1.35;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking(): void {
  if (ttsAvailable()) speechSynthesis.cancel();
}

// ---------- Reconnaissance vocale ----------

type RecCtor = new () => any;

function recognitionCtor(): RecCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function recognitionAvailable(): boolean {
  return !!recognitionCtor();
}

/** Écoute une phrase et renvoie les transcriptions possibles. */
export function listen(timeoutMs = 8000): { result: Promise<string[]>; stop: () => void } {
  const Ctor = recognitionCtor();
  if (!Ctor) return { result: Promise.reject(new Error("unsupported")), stop: () => {} };
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 5;
  rec.continuous = false;
  let timer: ReturnType<typeof setTimeout>;
  const result = new Promise<string[]>((resolve, reject) => {
    let got = false;
    rec.onresult = (e: any) => {
      got = true;
      const alts: string[] = [];
      for (let i = 0; i < e.results[0].length; i++) alts.push(e.results[0][i].transcript);
      resolve(alts);
    };
    rec.onerror = (e: any) => reject(new Error(e.error || "error"));
    rec.onend = () => {
      clearTimeout(timer);
      if (!got) resolve([]);
    };
    try {
      rec.start();
    } catch (err) {
      reject(err);
    }
    timer = setTimeout(() => rec.stop(), timeoutMs);
  });
  return { result, stop: () => rec.stop() };
}
