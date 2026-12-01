import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { fromDateKey, startOfDay, toDateKey } from "@/lib/dates";

/**
 * "오늘"을 기기 날짜 기준으로 계속 따라가는 값.
 *
 * 앱을 켜 둔 채 자정이 지나거나, 다음 날 아침에 다시 열었을 때도
 * 오늘의 레슨·연속 학습·요일 표시가 그날 날짜로 바뀌어야 한다.
 * 그래서 1분마다 한 번, 그리고 앱이 다시 앞으로 나올 때 날짜를 다시 확인한다.
 */
const CHECK_INTERVAL_MS = 60_000;

export function useToday(): Date {
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    const sync = () => {
      const next = toDateKey(new Date());
      setDateKey((current) => (current === next ? current : next));
    };

    sync();
    const timer = setInterval(sync, CHECK_INTERVAL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return useMemo(() => fromDateKey(dateKey) ?? startOfDay(new Date()), [dateKey]);
}
