import "@fontsource/nunito/400.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/nunito/900.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { sfx } from "./lib/sfx";
import { loadVoices, ttsAvailable } from "./lib/speech";
import { ProgressProvider } from "./store";
import "./styles/app.css";

void loadVoices();

// iOS : la synthèse vocale et l'audio doivent être « débloqués » par un premier toucher.
window.addEventListener(
  "pointerdown",
  () => {
    sfx.unlock();
    if (ttsAvailable()) {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  },
  { once: true },
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ProgressProvider>
      <App />
    </ProgressProvider>
  </StrictMode>,
);
