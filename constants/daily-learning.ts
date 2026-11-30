import { startOfDay, toDateKey, formatDisplayDate, formatWeekday } from "@/lib/dates";

/**
 * A small daily briefing: the date shown on the home/learn headers plus one
 * rotating encouragement line. No learning numbers live here — progress comes
 * from the learning store.
 */
export type DailyBriefing = {
  dateKey: string;
  displayDate: string;
  weekday: string;
  message: string;
  tip: string;
};

const MESSAGES = [
  "오늘은 한 문장만 제대로 소리 내봐요.",
  "어제 배운 표현 하나를 다시 꺼내볼까요?",
  "짧게 자주 하는 게 제일 오래 남아요.",
  "오늘의 표현은 실제 대화에서 바로 써봐요.",
  "소리 내어 읽으면 입이 먼저 기억해요.",
  "모르는 표현은 한 번 더 들어보면 돼요.",
  "5분만 해도 오늘은 어제보다 나아요.",
];

const TIPS = [
  "🔊 버튼으로 원어민 발음을 먼저 들어보세요.",
  "🐢 천천히 듣기로 한 글자씩 따라 말해보세요.",
  "플래시카드는 앞면만 보고 뜻을 떠올려 보세요.",
  "카드를 다 익히면 홈의 오늘 진행률이 채워져요.",
  "레벨 테스트를 다시 보면 내 레벨이 새로 저장돼요.",
];

const DAY_MS = 24 * 60 * 60 * 1000;
const ANCHOR = startOfDay(new Date(2026, 0, 1));

function getDayNumber(date: Date): number {
  return Math.floor((startOfDay(date).getTime() - ANCHOR.getTime()) / DAY_MS);
}

export function getDailyLearning(date = new Date()): DailyBriefing {
  const dayNumber = getDayNumber(date);
  const message = MESSAGES[((dayNumber % MESSAGES.length) + MESSAGES.length) % MESSAGES.length];
  const tip = TIPS[((dayNumber % TIPS.length) + TIPS.length) % TIPS.length];
  return {
    dateKey: toDateKey(date),
    displayDate: formatDisplayDate(date),
    weekday: formatWeekday(date),
    message,
    tip,
  };
}
