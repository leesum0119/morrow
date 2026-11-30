import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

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
import {
  describeAuthError,
  fetchLearningState,
  isSupabaseConfigured,
  requestSignIn,
  requestSignOut,
  requestSignUp,
  restoreSession,
  saveLearningState,
  type SupabaseSession,
  type SupabaseUser,
} from "@/lib/supabase";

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

/** idle = 로그인 전, syncing = 서버에 저장 중, synced = 서버와 같음, error = 저장 실패 */
export type SyncStatus = "idle" | "syncing" | "synced" | "error";

export type SignUpOutcome = {
  /** true면 Supabase가 확인 메일을 보냈고, 로그인은 메일 확인 뒤에 가능하다. */
  needsEmailConfirmation: boolean;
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

  /* 계정 · 서버 동기화 */
  authUser: SupabaseUser | null;
  isLoggedIn: boolean;
  /** 세션 복원이 끝날 때까지 true. */
  authLoading: boolean;
  syncStatus: SyncStatus;
  /** 마지막 동기화 실패 안내 문구(성공하면 null). */
  syncMessage: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<SignUpOutcome>;
  signOut: () => Promise<void>;
  /** 서버에서 기록을 다시 받아 병합한다(수동 재시도). */
  syncNow: () => Promise<void>;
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

const levelRank = (level: LevelId): number => LEVELS.indexOf(level);

const timeOf = (value: string): number => {
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Merges this device's learning state with the account's server copy.
 *
 * Nothing the learner did on either side is dropped: completed cards and lessons are combined,
 * a day keeps the larger count, the later level test wins, and the name and study language
 * picked on this device stay unless this device has none.
 */
export function mergeLearningStates(local: LearningState, remoteRaw: unknown): LearningState {
  const remote = normalizeState(remoteRaw);
  const preferLocalProfile =
    local.profile.name.trim().length > 0 || remote.profile.name.trim().length === 0;

  const levels: Record<Language, LevelId> = { ...local.levels };
  LANGUAGES.forEach((language) => {
    const localRank = levelRank(local.levels[language]);
    const remoteRank = levelRank(remote.levels[language]);
    if (remoteRank > localRank) levels[language] = remote.levels[language];
  });

  const dailyHistory: Record<string, DailyRecord> = { ...remote.dailyHistory };
  Object.entries(local.dailyHistory).forEach(([key, record]) => {
    const other = dailyHistory[key];
    dailyHistory[key] = other
      ? { cards: Math.max(other.cards, record.cards), minutes: Math.max(other.minutes, record.minutes) }
      : record;
  });

  const lastTestResult: Partial<Record<Language, TestResult>> = { ...remote.lastTestResult };
  LANGUAGES.forEach((language) => {
    const localResult = local.lastTestResult[language];
    const remoteResult = remote.lastTestResult[language];
    if (!localResult) return;
    if (!remoteResult || timeOf(localResult.at) >= timeOf(remoteResult.at)) {
      lastTestResult[language] = localResult;
    }
  });

  return {
    version: 1,
    profile: preferLocalProfile ? local.profile : remote.profile,
    levels,
    completedLessonIds: Array.from(
      new Set([...local.completedLessonIds, ...remote.completedLessonIds]),
    ),
    completedCardIds: Array.from(new Set([...local.completedCardIds, ...remote.completedCardIds])),
    dailyHistory,
    lastTestResult,
    onboarded: local.onboarded || remote.onboarded,
  };
}

const LearningContext = createContext<LearningContextValue | null>(null);

const roundMinutes = (value: number) => Math.round(Math.max(0, value) * 10) / 10;

/** 서버 저장은 잠깐 모아서 보낸다(카드 한 장마다 요청하지 않도록). */
const SYNC_DEBOUNCE_MS = 1200;

export function LearningProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LearningState>(createDefaultState);
  const [ready, setReady] = useState(false);

  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [authUser, setAuthUser] = useState<SupabaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => isSupabaseConfigured());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const stateRef = useRef<LearningState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  /** 서버에서 기록을 받아 병합하고 다시 올린 계정 id. 이 값이 같으면 안심하고 저장할 수 있다. */
  const syncedUserRef = useRef<string | null>(null);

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

  // 저장된 Supabase 세션을 되살린다. 설정이 없으면 바로 로컬 모드로 확정한다.
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    restoreSession()
      .then((restored) => {
        if (!active || !restored) return;
        setSession(restored);
        setAuthUser(restored.user);
      })
      .catch(() => {
        // An unreachable server leaves the app in local mode.
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runSync = useCallback(async (current: SupabaseSession) => {
    const userId = current.user.id;
    setSyncStatus("syncing");
    setSyncMessage(null);
    try {
      const remote = await fetchLearningState(current);
      if (remote.session.user.id !== userId) return;

      setSession((previous) => (previous && previous.user.id === userId ? remote.session : previous));

      const merged = remote.state ? mergeLearningStates(stateRef.current, remote.state) : stateRef.current;
      setState(merged);

      const nextSession = await saveLearningState(
        remote.session,
        merged as unknown as Record<string, unknown>,
      );
      setSession((previous) => (previous && previous.user.id === userId ? nextSession : previous));
      syncedUserRef.current = userId;
      setSyncStatus("synced");
    } catch (error) {
      syncedUserRef.current = null;
      setSyncStatus("error");
      setSyncMessage(describeAuthError(error));
    }
  }, []);

  // 로그인/세션 복원 직후 한 번 서버 기록을 당겨와 병합한다.
  useEffect(() => {
    if (!ready || !session) return;
    if (syncedUserRef.current === session.user.id) return;
    void runSync(session);
  }, [ready, session, runSync]);

  // 로컬 저장은 항상, 서버 저장은 병합이 끝난 계정에만.
  useEffect(() => {
    if (!ready) return;
    void AsyncStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(state)).catch(() => {});

    if (!session || syncedUserRef.current !== session.user.id) return;

    const pending = state;
    const timer = setTimeout(() => {
      setSyncStatus("syncing");
      saveLearningState(session, pending as unknown as Record<string, unknown>)
        .then((next) => {
          setSession((previous) => {
            if (!previous || previous.user.id !== next.user.id) return previous;
            if (
              previous.accessToken === next.accessToken &&
              previous.expiresAt === next.expiresAt
            ) {
              return previous;
            }
            return next;
          });
          setSyncStatus("synced");
          setSyncMessage(null);
        })
        .catch((error) => {
          setSyncStatus("error");
          setSyncMessage(describeAuthError(error));
        });
    }, SYNC_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [ready, state, session]);

  const update = useCallback((updater: (current: LearningState) => LearningState) => {
    setState((current) => updater(current));
  }, []);

  /** 계정 이메일만 있고 이름이 없으면 이메일 앞부분을 이름으로 채워 홈 화면이 비지 않게 한다. */
  const fillNameFromEmail = useCallback(
    (email: string) => {
      if (stateRef.current.profile.name.trim()) return;
      const fallback = email.trim().split("@")[0]?.slice(0, 20) ?? "";
      if (!fallback) return;
      update((current) =>
        current.profile.name.trim()
          ? current
          : { ...current, profile: { ...current.profile, name: fallback } },
      );
    },
    [update],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const next = await requestSignIn(email, password);
      syncedUserRef.current = null;
      setSession(next);
      setAuthUser(next.user);
      setSyncStatus("idle");
      setSyncMessage(null);
      fillNameFromEmail(email);
    },
    [fillNameFromEmail],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string): Promise<SignUpOutcome> => {
      const result = await requestSignUp(email, password);
      if (result.session) {
        syncedUserRef.current = null;
        setSession(result.session);
        setAuthUser(result.session.user);
        setSyncStatus("idle");
        setSyncMessage(null);
        fillNameFromEmail(email);
      }
      return { needsEmailConfirmation: result.needsEmailConfirmation };
    },
    [fillNameFromEmail],
  );

  const signOut = useCallback(async () => {
    const current = session;
    syncedUserRef.current = null;
    setSession(null);
    setAuthUser(null);
    setSyncStatus("idle");
    setSyncMessage(null);
    await requestSignOut(current);
  }, [session]);

  const syncNow = useCallback(async () => {
    if (!session) return;
    syncedUserRef.current = null;
    await runSync(session);
  }, [session, runSync]);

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
      authUser,
      isLoggedIn: Boolean(authUser && session),
      authLoading,
      syncStatus,
      syncMessage,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      syncNow,
    }),
    [
      state,
      ready,
      setName,
      setPreferredLanguage,
      setLevel,
      completeCard,
      saveTestResults,
      resetProgress,
      authUser,
      session,
      authLoading,
      syncStatus,
      syncMessage,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      syncNow,
    ],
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
