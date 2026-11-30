import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import {
  LANGUAGES,
  LEVELS,
  getCards,
  getLesson,
  type Flashcard,
  type Language,
  type LevelId,
} from "@/constants/learning-data";
import { isDateKey, toDateKey } from "@/lib/dates";

export const LEARNING_STORAGE_KEY = "morrow_learning_state_v1";

export type DailyRecord = {
  /** Completed cards recorded that day (a card repeated on another day counts again). */
  cards: number;
  /** Study minutes recorded that day. */
  minutes: number;
};

export type TestResult = {
  score: number;
  total: number;
  level: LevelId;
  /** ISO timestamp of the test. */
  at: string;
};

export type LearningProfile = {
  name: string;
  preferredLanguage: Language;
};

export type LearningState = {
  version: 1;
  profile: LearningProfile;
  levels: Record<Language, LevelId>;
  completedLessonIds: string[];
  completedCardIds: string[];
  dailyHistory: Record<string, DailyRecord>;
  lastTestResult: Partial<Record<Language, TestResult>>;
  onboarded: boolean;
};

export type CompleteCardInput = {
  card: Flashcard;
  /** Minutes spent on the card before marking it done. */
  minutes: number;
};

type LearningContextValue = {
  state: LearningState;
  ready: boolean;
  profile: LearningProfile;
  levels: Record<Language, LevelId>;
  setName: (name: string) => void;
  setPreferredLanguage: (language: Language) => void;
  setLevel: (language: Language, level: LevelId) => void;
  completeCard: (input: CompleteCardInput) => void;
  saveTestResults: (results: Partial<Record<Language, TestResult>>) => void;
  resetProgress: () => void;
};

export function createDefaultState(): LearningState {
  return {
    version: 1,
    profile: { name: "", preferredLanguage: "chinese" },
    levels: { english: "starter", chinese: "starter" },
    completedLessonIds: [],
    completedCardIds: [],
    dailyHistory: {},
    lastTestResult: {},
    onboarded: false,
  };
}

function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as string[]).includes(value);
}

function isLevel(value: unknown): value is LevelId {
  return typeof value === "string" && (LEVELS as string[]).includes(value);
}

function toNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

/** Stored JSON can come from an older build or a broken write, so every field is re-checked. */
export function normalizeState(raw: unknown): LearningState {
  const base = createDefaultState();
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Record<string, unknown>;

  const rawProfile = (input.profile ?? {}) as Record<string, unknown>;
  const name = typeof rawProfile.name === "string" ? rawProfile.name.slice(0, 20) : "";
  const preferredLanguage = isLanguage(rawProfile.preferredLanguage)
    ? rawProfile.preferredLanguage
    : base.profile.preferredLanguage;

  const rawLevels = (input.levels ?? {}) as Record<string, unknown>;
  const levels: Record<Language, LevelId> = {
    english: isLevel(rawLevels.english) ? rawLevels.english : base.levels.english,
    chinese: isLevel(rawLevels.chinese) ? rawLevels.chinese : base.levels.chinese,
  };

  const completedLessonIds = Array.isArray(input.completedLessonIds)
    ? input.completedLessonIds.filter((id): id is string => typeof id === "string")
    : [];
  const completedCardIds = Array.isArray(input.completedCardIds)
    ? Array.from(new Set(input.completedCardIds.filter((id): id is string => typeof id === "string")))
    : [];

  const dailyHistory: Record<string, DailyRecord> = {};
  if (input.dailyHistory && typeof input.dailyHistory === "object") {
    Object.entries(input.dailyHistory as Record<string, unknown>).forEach(([key, value]) => {
      if (!isDateKey(key) || !value || typeof value !== "object") return;
      const record = value as Record<string, unknown>;
      const cards = Math.round(toNumber(record.cards));
      const minutes = Math.round(toNumber(record.minutes) * 10) / 10;
      if (cards <= 0 && minutes <= 0) return;
      dailyHistory[key] = { cards, minutes };
    });
  }

  const lastTestResult: Partial<Record<Language, TestResult>> = {};
  if (input.lastTestResult && typeof input.lastTestResult === "object") {
    Object.entries(input.lastTestResult as Record<string, unknown>).forEach(([key, value]) => {
      if (!isLanguage(key) || !value || typeof value !== "object") return;
      const result = value as Record<string, unknown>;
      if (!isLevel(result.level)) return;
      lastTestResult[key] = {
        score: Math.round(toNumber(result.score)),
        total: Math.round(toNumber(result.total)),
        level: result.level,
        at: typeof result.at === "string" ? result.at : new Date().toISOString(),
      };
    });
  }

  return {
    version: 1,
    profile: { name, preferredLanguage },
    levels,
    completedLessonIds: Array.from(new Set(completedLessonIds)),
    completedCardIds,
    dailyHistory,
    lastTestResult,
    onboarded: input.onboarded === true || name.trim().length > 0,
  };
}

const LearningContext = createContext<LearningContextValue | null>(null);

const roundMinutes = (value: number) => Math.round(Math.max(0, value) * 10) / 10;

export function LearningProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LearningState>(createDefaultState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LEARNING_STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        try {
          setState(normalizeState(JSON.parse(raw)));
        } catch {
          // A broken payload is replaced by the defaults on the next write.
        }
      })
      .catch(() => {
        // Storage can be unavailable (private mode); the app keeps working in memory.
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    void AsyncStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [ready, state]);

  const update = useCallback((updater: (current: LearningState) => LearningState) => {
    setState((current) => updater(current));
  }, []);

  const setName = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 20);
      update((current) => ({
        ...current,
        profile: { ...current.profile, name: trimmed },
        onboarded: true,
      }));
    },
    [update],
  );

  const setPreferredLanguage = useCallback(
    (language: Language) => {
      update((current) => ({
        ...current,
        profile: { ...current.profile, preferredLanguage: language },
      }));
    },
    [update],
  );

  const setLevel = useCallback(
    (language: Language, level: LevelId) => {
      update((current) => ({
        ...current,
        levels: { ...current.levels, [language]: level },
      }));
    },
    [update],
  );

  const completeCard = useCallback(
    ({ card, minutes }: CompleteCardInput) => {
      update((current) => {
        const todayKey = toDateKey(new Date());
        const record = current.dailyHistory[todayKey] ?? { cards: 0, minutes: 0 };
        const alreadyCompleted = current.completedCardIds.includes(card.id);
        const completedCardIds = alreadyCompleted
          ? current.completedCardIds
          : [...current.completedCardIds, card.id];

        const deck = getCards(card.language, card.level);
        const lesson = getLesson(card.language, card.level);
        const deckFinished =
          deck.length > 0 && deck.every((item) => completedCardIds.includes(item.id));
        const completedLessonIds =
          deckFinished && !current.completedLessonIds.includes(lesson.id)
            ? [...current.completedLessonIds, lesson.id]
            : current.completedLessonIds;

        return {
          ...current,
          completedCardIds,
          completedLessonIds,
          dailyHistory: {
            ...current.dailyHistory,
            [todayKey]: {
              cards: record.cards + 1,
              minutes: roundMinutes(record.minutes + Math.max(0.2, minutes)),
            },
          },
        };
      });
    },
    [update],
  );

  const saveTestResults = useCallback(
    (results: Partial<Record<Language, TestResult>>) => {
      update((current) => {
        const levels = { ...current.levels };
        const lastTestResult = { ...current.lastTestResult };
        LANGUAGES.forEach((language) => {
          const result = results[language];
          if (!result) return;
          levels[language] = result.level;
          lastTestResult[language] = result;
        });
        return { ...current, levels, lastTestResult, onboarded: true };
      });
    },
    [update],
  );

  const resetProgress = useCallback(() => {
    update((current) => ({
      ...current,
      completedLessonIds: [],
      completedCardIds: [],
      dailyHistory: {},
      lastTestResult: {},
    }));
  }, [update]);

  const value = useMemo<LearningContextValue>(
    () => ({
      state,
      ready,
      profile: state.profile,
      levels: state.levels,
      setName,
      setPreferredLanguage,
      setLevel,
      completeCard,
      saveTestResults,
      resetProgress,
    }),
    [state, ready, setName, setPreferredLanguage, setLevel, completeCard, saveTestResults, resetProgress],
  );

  return <LearningContext.Provider value={value}>{children}</LearningContext.Provider>;
}

export function useLearning(): LearningContextValue {
  const context = useContext(LearningContext);
  if (!context) {
    throw new Error("useLearning must be used inside LearningProvider");
  }
  return context;
}
