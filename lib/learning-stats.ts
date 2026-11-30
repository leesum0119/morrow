import { LANGUAGES, flashcards, type Language, type LevelId } from "@/constants/learning-data";
import { countDayStreak, getWeekDates, toDateKey, WEEKDAY_LABELS } from "@/lib/dates";
import type { DailyRecord, LearningState } from "@/lib/learning-store";

const EMPTY_RECORD: DailyRecord = { cards: 0, minutes: 0 };

export function getDayRecord(state: LearningState, date: Date): DailyRecord {
  return state.dailyHistory[toDateKey(date)] ?? EMPTY_RECORD;
}

export function getTodayCards(state: LearningState, date: Date = new Date()): number {
  return getDayRecord(state, date).cards;
}

export function getTodayMinutes(state: LearningState, date: Date = new Date()): number {
  return getDayRecord(state, date).minutes;
}

export type WeekDay = {
  key: string;
  label: string;
  cards: number;
  minutes: number;
  done: boolean;
  isToday: boolean;
  isFuture: boolean;
};

export function getWeekDays(state: LearningState, date: Date = new Date()): WeekDay[] {
  const todayKey = toDateKey(date);
  return getWeekDates(date).map((day, index) => {
    const key = toDateKey(day);
    const record = state.dailyHistory[key] ?? EMPTY_RECORD;
    return {
      key,
      label: WEEKDAY_LABELS[index],
      cards: record.cards,
      minutes: record.minutes,
      done: record.cards > 0,
      isToday: key === todayKey,
      isFuture: key > todayKey,
    };
  });
}

export function getStreak(state: LearningState, date: Date = new Date()): number {
  return countDayStreak((key) => (state.dailyHistory[key]?.cards ?? 0) > 0, date);
}

export function getWeeklyMinutes(state: LearningState, date: Date = new Date()): number {
  const total = getWeekDays(state, date).reduce((sum, day) => sum + (day.cards > 0 ? day.minutes : 0), 0);
  return Math.round(total);
}

export function getWeeklyCards(state: LearningState, date: Date = new Date()): number {
  return getWeekDays(state, date).reduce((sum, day) => sum + day.cards, 0);
}

/** Every card completion ever recorded, repeats included. */
export function getTotalCardsStudied(state: LearningState): number {
  return Object.values(state.dailyHistory).reduce((sum, record) => sum + record.cards, 0);
}

export function getTotalStudyMinutes(state: LearningState): number {
  const total = Object.values(state.dailyHistory).reduce((sum, record) => sum + record.minutes, 0);
  return Math.round(total);
}

export function getUniqueCardCount(state: LearningState, language?: Language): number {
  const completed = new Set(state.completedCardIds);
  return flashcards.filter((card) => (language ? card.language === language : true) && completed.has(card.id)).length;
}

export type Progress = { completed: number; total: number; percent: number };

export function getLanguageProgress(state: LearningState, language: Language): Progress {
  const completed = getUniqueCardCount(state, language);
  const total = flashcards.filter((card) => card.language === language).length;
  return { completed, total, percent: total > 0 ? completed / total : 0 };
}

export function getLevelProgress(state: LearningState, level: LevelId): Progress {
  const completedSet = new Set(state.completedCardIds);
  const levelCards = flashcards.filter((card) => card.level === level);
  const completed = levelCards.filter((card) => completedSet.has(card.id)).length;
  const total = levelCards.length;
  return { completed, total, percent: total > 0 ? completed / total : 0 };
}

export function getOverallProgress(state: LearningState): Progress {
  const completed = getUniqueCardCount(state);
  const total = flashcards.length;
  return { completed, total, percent: total > 0 ? completed / total : 0 };
}

/** Level suggestion for one language, used by the level test. */
export function recommendLevel(correct: number, total: number): LevelId {
  if (total <= 0) return "starter";
  const ratio = correct / total;
  if (ratio >= 0.75) return "upper";
  if (ratio >= 0.5) return "intermediate";
  if (ratio >= 0.25) return "beginner";
  return "starter";
}

export type BadgeId = "first-card" | "streak-3" | "streak-7" | "cards-10" | "cards-30" | "level-test";

export type Badge = {
  id: BadgeId;
  title: string;
  description: string;
  earned: boolean;
};

export function getBadges(state: LearningState, date: Date = new Date()): Badge[] {
  const uniqueCards = getUniqueCardCount(state);
  const streak = getStreak(state, date);
  const testedLanguages = LANGUAGES.filter((language) => Boolean(state.lastTestResult[language])).length;

  return [
    {
      id: "first-card",
      title: "첫 걸음",
      description: uniqueCards > 0 ? "첫 표현을 완료했어요" : "표현 1개를 완료하면 받아요",
      earned: uniqueCards > 0,
    },
    {
      id: "streak-3",
      title: "3일 연속",
      description: streak >= 3 ? `${streak}일째 이어가는 중이에요` : "3일 연속 학습하면 받아요",
      earned: streak >= 3,
    },
    {
      id: "streak-7",
      title: "7일 연속",
      description: streak >= 7 ? `${streak}일째 이어가는 중이에요` : "7일 연속 학습하면 받아요",
      earned: streak >= 7,
    },
    {
      id: "cards-10",
      title: "표현 10개",
      description:
        uniqueCards >= 10 ? `${uniqueCards}개 표현을 익혔어요` : `표현 ${10 - uniqueCards}개 더 익히면 받아요`,
      earned: uniqueCards >= 10,
    },
    {
      id: "cards-30",
      title: "표현 30개",
      description:
        uniqueCards >= 30 ? `${uniqueCards}개 표현을 익혔어요` : `표현 ${30 - uniqueCards}개 더 익히면 받아요`,
      earned: uniqueCards >= 30,
    },
    {
      id: "level-test",
      title: "레벨 찾기",
      description:
        testedLanguages > 0 ? `${testedLanguages}개 언어 레벨을 확인했어요` : "레벨 테스트를 한 번 보면 받아요",
      earned: testedLanguages > 0,
    },
  ];
}
