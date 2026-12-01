/**
 * 앱이 갑자기 꺼지거나 화면이 그려지다 실패했을 때, 그 이유를 기기에 남겨 둔다.
 *
 * APK(릴리즈 빌드)에서는 빨간 오류 화면이 뜨지 않고 조용히 꺼지기 때문에,
 * 다음에 앱을 열었을 때 "지난번에 이런 오류가 있었다"를 볼 수 있어야 원인을 고칠 수 있다.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

export const CRASH_LOG_KEY = "morrow_last_crash_v1";

export type CrashEntry = {
  /** ISO 시각 */
  at: string;
  /** render | fatal | error | startup */
  kind: string;
  message: string;
  stack?: string;
};

function describe(error: unknown): string {
  if (error instanceof Error) return error.message || String(error);
  if (typeof error === "string") return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function stackOf(error: unknown): string | undefined {
  if (error instanceof Error && typeof error.stack === "string") {
    return error.stack.slice(0, 4000);
  }
  return undefined;
}

export async function recordCrash(kind: string, error: unknown, extra?: string): Promise<void> {
  const entry: CrashEntry = {
    at: new Date().toISOString(),
    kind,
    message: describe(error).slice(0, 1200),
    stack: (extra ? `${extra}\n` : "") + (stackOf(error) ?? ""),
  };
  try {
    await AsyncStorage.setItem(CRASH_LOG_KEY, JSON.stringify(entry));
  } catch {
    // 저장할 수 없으면 조용히 넘어간다. 오류 기록 때문에 앱이 또 멈추면 안 된다.
  }
}

export async function readLastCrash(): Promise<CrashEntry | null> {
  try {
    const raw = await AsyncStorage.getItem(CRASH_LOG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CrashEntry> | null;
    if (!parsed || typeof parsed.message !== "string") return null;
    return {
      at: typeof parsed.at === "string" ? parsed.at : "",
      kind: typeof parsed.kind === "string" ? parsed.kind : "error",
      message: parsed.message,
      stack: typeof parsed.stack === "string" ? parsed.stack : undefined,
    };
  } catch {
    return null;
  }
}

export async function clearLastCrash(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CRASH_LOG_KEY);
  } catch {
    // 지울 게 없으면 그만이다.
  }
}

type ErrorUtilsLike = {
  setGlobalHandler: (handler: (error: unknown, isFatal?: boolean) => void) => void;
  getGlobalHandler?: () => (error: unknown, isFatal?: boolean) => void;
};

/**
 * React 밖에서 난 오류(모듈 초기화, 비동기 콜백 등)도 기록한다.
 * 원래 핸들러는 그대로 호출해서 개발 중 동작은 유지한다.
 */
export function installGlobalErrorHandler(): void {
  const errorUtils = (globalThis as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (!errorUtils || typeof errorUtils.setGlobalHandler !== "function") return;
  const flag = globalThis as { __morrowErrorHandlerInstalled?: boolean };
  if (flag.__morrowErrorHandlerInstalled) return;

  const previous = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error, isFatal) => {
    void recordCrash(isFatal ? "fatal" : "error", error);
    try {
      previous?.(error, isFatal);
    } catch {
      // 이전 핸들러가 없거나 실패해도 앱을 멈추지 않는다.
    }
  });
  flag.__morrowErrorHandlerInstalled = true;
}
