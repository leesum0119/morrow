/**
 * Pronunciation playback.
 *
 * The app ships without a native TTS package, so the web build uses the browser's
 * built-in Web Speech API. Native builds simply report "unsupported" and the UI
 * hides/blurs the button instead of throwing.
 */
import { Platform } from "react-native";

import type { Language } from "@/constants/learning-data";

export const SPEECH_LOCALE: Record<Language, string> = {
  english: "en-US",
  chinese: "zh-CN",
};

export const SPEECH_RATES = {
  normal: 0.9,
  slow: 0.55,
} as const;

type SpeechVoiceLike = {
  name: string;
  lang: string;
  default?: boolean;
  localService?: boolean;
};

type SpeechUtteranceLike = {
  text: string;
  lang: string;
  rate: number;
  pitch: number;
  volume: number;
  voice: SpeechVoiceLike | null;
  onend?: ((event?: unknown) => void) | null;
  onerror?: ((event?: unknown) => void) | null;
};

type SpeechSynthesisLike = {
  cancel: () => void;
  speak: (utterance: SpeechUtteranceLike) => void;
  getVoices: () => SpeechVoiceLike[];
  speaking?: boolean;
};

type UtteranceConstructor = new (text: string) => SpeechUtteranceLike;

type SpeechWindow = {
  speechSynthesis?: SpeechSynthesisLike;
  SpeechSynthesisUtterance?: UtteranceConstructor;
};

// Chrome can garbage-collect an utterance that is still queued, which cuts the audio.
let currentUtterance: SpeechUtteranceLike | null = null;

function getSpeechWindow(): SpeechWindow | null {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  return window as unknown as SpeechWindow;
}

export function isSpeechSupported(): boolean {
  const speechWindow = getSpeechWindow();
  return Boolean(speechWindow?.speechSynthesis && speechWindow?.SpeechSynthesisUtterance);
}

function pickVoice(synthesis: SpeechSynthesisLike, locale: string): SpeechVoiceLike | null {
  let voices: SpeechVoiceLike[] = [];
  try {
    voices = synthesis.getVoices() ?? [];
  } catch {
    return null;
  }
  if (voices.length === 0) return null;

  const normalizedLocale = locale.toLowerCase().replace("_", "-");
  const exact = voices.find((voice) => voice.lang?.toLowerCase().replace("_", "-") === normalizedLocale);
  if (exact) return exact;

  const languagePrefix = normalizedLocale.slice(0, 2);
  const sameLanguage = voices.filter((voice) =>
    voice.lang?.toLowerCase().replace("_", "-").startsWith(languagePrefix),
  );
  if (sameLanguage.length === 0) return null;
  return sameLanguage.find((voice) => voice.localService) ?? sameLanguage[0];
}

/**
 * Speaks `text` in the requested language.
 * Returns false when the platform cannot speak, so the caller can show a hint.
 */
export function speakText(text: string, language: Language, rate: number = SPEECH_RATES.normal): boolean {
  const phrase = text.trim();
  if (!phrase) return false;

  const speechWindow = getSpeechWindow();
  const synthesis = speechWindow?.speechSynthesis;
  const Utterance = speechWindow?.SpeechSynthesisUtterance;
  if (!synthesis || !Utterance) return false;

  try {
    synthesis.cancel();
    const locale = SPEECH_LOCALE[language];
    const utterance = new Utterance(phrase);
    utterance.lang = locale;
    utterance.rate = Math.min(Math.max(rate, 0.4), 1.4);
    utterance.pitch = 1;
    utterance.volume = 1;
    const voice = pickVoice(synthesis, locale);
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      if (currentUtterance === utterance) currentUtterance = null;
    };
    utterance.onerror = () => {
      if (currentUtterance === utterance) currentUtterance = null;
    };
    currentUtterance = utterance;
    synthesis.speak(utterance);
    return true;
  } catch {
    currentUtterance = null;
    return false;
  }
}

export function stopSpeech(): void {
  const synthesis = getSpeechWindow()?.speechSynthesis;
  currentUtterance = null;
  try {
    synthesis?.cancel();
  } catch {
    // Nothing to stop.
  }
}

/** Human readable label for the language, used in accessibility labels. */
export function getSpeechLanguageLabel(language: Language): string {
  return language === "chinese" ? "중국어" : "영어";
}
