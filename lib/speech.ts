/**
 * Pronunciation playback.
 *
 * Web uses the browser's built-in Web Speech API. The native app has no TTS engine bundled
 * (no `expo-speech`), so it can play a TTS audio URL through `expo-audio` when
 * `EXPO_PUBLIC_TTS_ENDPOINT` is configured. Without that setting the button reports that
 * pronunciation is only available on the web instead of throwing.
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

/** Shown when the current platform cannot speak at all. */
export const SPEECH_UNSUPPORTED_NOTE =
  "이 기기에서는 발음을 들을 수 없어요. 웹 버전(morrow-ibzu.vercel.app)에서 들어보세요.";

const TTS_ENDPOINT = (process.env.EXPO_PUBLIC_TTS_ENDPOINT ?? "").trim();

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

/** Only the expo-audio surface this module touches. */
type AudioPlayerLike = {
  volume?: number;
  playbackRate?: number;
  play?: () => void;
  pause?: () => void;
  seekTo?: (seconds: number) => unknown;
  remove?: () => void;
  release?: () => void;
};

// Chrome can garbage-collect an utterance that is still queued, which cuts the audio.
let currentUtterance: SpeechUtteranceLike | null = null;
let currentNativePlayer: AudioPlayerLike | null = null;

function getSpeechWindow(): SpeechWindow | null {
  if (Platform.OS !== "web" || typeof window === "undefined") return null;
  return window as unknown as SpeechWindow;
}

export function isSpeechSupported(): boolean {
  if (Platform.OS !== "web") return TTS_ENDPOINT.length > 0;
  const speechWindow = getSpeechWindow();
  return Boolean(speechWindow?.speechSynthesis && speechWindow?.SpeechSynthesisUtterance);
}

/** 안내가 필요한 경우에만 문구를 돌려준다(지원되면 null). */
export function getSpeechSupportHint(): string | null {
  return isSpeechSupported() ? null : SPEECH_UNSUPPORTED_NOTE;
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

function buildTtsUrl(phrase: string, language: Language): string | null {
  if (!TTS_ENDPOINT) return null;
  const locale = SPEECH_LOCALE[language];
  const encodedPhrase = encodeURIComponent(phrase);
  if (TTS_ENDPOINT.includes("{text}") || TTS_ENDPOINT.includes("{lang}")) {
    return TTS_ENDPOINT.replace(/\{text\}/g, encodedPhrase).replace(/\{lang\}/g, encodeURIComponent(locale));
  }
  const separator = TTS_ENDPOINT.includes("?") ? "&" : "?";
  return `${TTS_ENDPOINT}${separator}lang=${encodeURIComponent(locale)}&text=${encodedPhrase}`;
}

function releaseNativePlayer(): void {
  const player = currentNativePlayer;
  currentNativePlayer = null;
  if (!player) return;
  try {
    player.pause?.();
  } catch {
    // Already stopped.
  }
  try {
    const dispose = player.remove ?? player.release;
    dispose?.call(player);
  } catch {
    // Nothing else to release.
  }
}

/** Native fallback: play a TTS audio URL through expo-audio, never throwing. */
function speakOnNative(phrase: string, language: Language, rate: number): boolean {
  const url = buildTtsUrl(phrase, language);
  if (!url) return false;
  try {
    // Required lazily so the web bundle never initialises the native audio module.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const audioModule = require("expo-audio") as {
      createAudioPlayer?: (source: unknown) => AudioPlayerLike | null;
    };
    if (typeof audioModule.createAudioPlayer !== "function") return false;

    releaseNativePlayer();
    const player = audioModule.createAudioPlayer({ uri: url });
    if (!player) return false;

    player.volume = 1;
    const speed = Math.min(Math.max(rate, 0.4), 1.4);
    player.playbackRate = speed;
    player.play?.();
    currentNativePlayer = player;
    return true;
  } catch {
    releaseNativePlayer();
    return false;
  }
}

/**
 * Speaks `text` in the requested language.
 * Returns false when the platform cannot speak, so the caller can show a hint.
 */
export function speakText(text: string, language: Language, rate: number = SPEECH_RATES.normal): boolean {
  const phrase = text.trim();
  if (!phrase) return false;

  if (Platform.OS !== "web") {
    return speakOnNative(phrase, language, rate);
  }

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
  currentUtterance = null;
  releaseNativePlayer();
  const synthesis = getSpeechWindow()?.speechSynthesis;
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
