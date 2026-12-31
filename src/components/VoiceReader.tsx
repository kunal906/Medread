"use client";

import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import type { Lang } from "@/data/biomarkers";
import { UI_TEXT } from "@/data/biomarkers";

interface Props {
  text: string;
  lang: Lang;
}

function pickVoice(lang: Lang): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const want =
    lang === "bn" ? ["bn", "bn-IN", "bn-BD"] : lang === "hi" ? ["hi", "hi-IN", "en-IN"] : ["en-IN", "en-US", "en-GB", "en"];
  for (const prefix of want) {
    const v = voices.find((vv) => vv.lang.toLowerCase().startsWith(prefix.toLowerCase()));
    if (v) return v;
  }
  // fallback to any english
  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) || voices[0] || null;
}

export function VoiceReader({ text, lang }: Props) {
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  useEffect(() => {
    // stop speaking if text changes
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [text]);

  const toggle = () => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(lang);
    if (voice) utter.voice = voice;
    utter.rate = 0.95;
    utter.pitch = 1;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    synth.speak(utter);
    setSpeaking(true);
  };

  if (!supported) return null;

  return (
    <button
      onClick={toggle}
      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-teal-50 hover:bg-teal-100 dark:bg-teal-900/30 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-300 transition-colors print:hidden"
      aria-pressed={speaking}
      title={speaking ? UI_TEXT.stopReading[lang] : UI_TEXT.readAloud[lang]}
    >
      {speaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      {speaking ? UI_TEXT.stopReading[lang] : UI_TEXT.readAloud[lang]}
    </button>
  );
}
