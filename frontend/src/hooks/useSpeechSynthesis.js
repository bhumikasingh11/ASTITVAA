import { useCallback, useEffect, useState } from "react";

export function useSpeechSynthesis() {
  const [speaking, setSpeaking] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState("");
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text, langCode = "en") => {
      setVoiceNotice("");
      if (!supported || !text?.trim()) {
        setVoiceNotice("Spoken playback is not available on this device.");
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetTag = langCode === "hi" ? "hi-IN" : langCode === "hi-Latn" ? "en-IN" : "en-IN";
      utterance.lang = targetTag;
      utterance.rate = 0.95;

      const voices = window.speechSynthesis.getVoices() || [];
      const exact = voices.find((v) => v.lang?.toLowerCase() === targetTag.toLowerCase());
      const prefix = voices.find((v) => v.lang?.toLowerCase().startsWith(targetTag.slice(0, 2).toLowerCase()));
      if (exact || prefix) {
        utterance.voice = exact || prefix;
      } else if (langCode === "hi") {
        setVoiceNotice("Hindi voice is not installed on this device; using default browser voice.");
      }

      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => {
        setSpeaking(false);
        setVoiceNotice("Audio playback stopped or is unavailable.");
      };
      window.speechSynthesis.speak(utterance);
    },
    [supported]
  );

  useEffect(() => () => stop(), [stop]);

  return { speaking, supported, voiceNotice, speak, stop };
}
