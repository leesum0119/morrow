/**
 * Lightweight Supabase client for Morrow.
 *
 * The app deliberately avoids `@supabase/supabase-js` (and any new dependency) because the
 * web/EAS builds resolve dependencies from the committed pnpm lockfile. Everything here is
 * plain `fetch` against the Supabase REST endpoints:
 *
 *  - Auth:     `${url}/auth/v1/...`   (signup, password grant, refresh, logout, user)
 *  - PostgREST: `${url}/rest/v1/user_learning_state` (one JSON row per account)
 *
 * When `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` are not set the whole
 * module reports `isSupabaseConfigured() === false` and the app keeps working in local mode.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

export const SUPABASE_SESSION_STORAGE_KEY = "morrow_supabase_session_v1";
export const SUPABASE_STATE_TABLE = "user_learning_state";

/*
 * 공개(public) 프로젝트 값. Publishable Key는 클라이언트에 넣고 배포하는 것이 전제된 키이고,
 * 실제 데이터 접근은 supabase/schema.sql의 RLS(auth.uid() = user_id)로 막혀 있다.
 * `EXPO_PUBLIC_*` 환경변수를 넣으면 그 값이 우선이고, 없으면 아래 기본값으로 바로 동작한다.
 */
const DEFAULT_SUPABASE_URL = "https://smtitmhqvlxqeiiypopg.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_VD6cZIe3Fai-eP8rIQf-Vg_lHrN5bAD";

const RAW_SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? "").trim();
const RAW_SUPABASE_ANON_KEY = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

/** Project URL without a trailing slash, e.g. `https://abcdefgh.supabase.co`. */
export const SUPABASE_URL = (RAW_SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, "");
/** 공개 키(Publishable Key). `apikey` 헤더에만 쓰고 `Authorization` 헤더에는 절대 넣지 않는다. */
export const SUPABASE_ANON_KEY = RAW_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
}

export type SupabaseUser = {
  id: string;
  email: string | null;
};

export type SupabaseSession = {
  accessToken: string;
  refreshToken: string;
  /** Expiry as epoch milliseconds. */
  expiresAt: number;
  user: SupabaseUser;
};

export class SupabaseError extends Error {
  /** HTTP status, or 0 when the request never reached the server. */
  status: number;
  /** Supabase `error_code` / PostgREST `code` when the response carried one. */
  code: string | null;

  constructor(message: string, status: number, code: string | null = null) {
    super(message);
    this.name = "SupabaseError";
    this.status = status;
    this.code = code;
  }
}

type RawAuthResponse = {
  access_token?: string;
  refresh_token?: string;
  /** Seconds since epoch. */
  expires_at?: number;
  /** Seconds from now. */
  expires_in?: number;
  user?: { id?: string; email?: string | null } | null;
};

type RequestInitLike = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  accessToken?: string;
  headers?: Record<string, string>;
};

function readMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const candidates = [record.message, record.msg, record.error_description, record.error, record.hint];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) return candidate;
  }
  return null;
}

function readCode(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  if (typeof record.error_code === "string") return record.error_code;
  if (typeof record.code === "string") return record.code;
  if (typeof record.error === "string") return record.error;
  return null;
}

async function request<T>(path: string, init: RequestInitLike = {}): Promise<T | null> {
  if (!isSupabaseConfigured()) {
    throw new SupabaseError("Supabase 설정이 없어 서버에 연결할 수 없어요.", 0, "not_configured");
  }

  const headers: Record<string, string> = {
    // Publishable Key는 JWT가 아니므로 `apikey`에만 넣는다. `Authorization`에는 로그인으로 받은
    // 실제 access_token(JWT)만 넣고, 없으면 헤더 자체를 보내지 않는다.
    apikey: SUPABASE_ANON_KEY,
    Accept: "application/json",
    ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(init.accessToken ? { Authorization: `Bearer ${init.accessToken}` } : {}),
    ...init.headers,
  };

  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new SupabaseError("인터넷에 연결하지 못했어요. 연결을 확인해 주세요.", 0, "network");
  }

  if (response.status === 204) return null;

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new SupabaseError(
      readMessage(payload) ?? `서버가 요청을 처리하지 못했어요. (${response.status})`,
      response.status,
      readCode(payload),
    );
  }

  return (payload ?? null) as T | null;
}

function toSession(raw: RawAuthResponse | null): SupabaseSession | null {
  if (!raw) return null;
  const accessToken = typeof raw.access_token === "string" ? raw.access_token : "";
  const refreshToken = typeof raw.refresh_token === "string" ? raw.refresh_token : "";
  const userId = typeof raw.user?.id === "string" ? raw.user.id : "";
  if (!accessToken || !refreshToken || !userId) return null;

  const expiresAt =
    typeof raw.expires_at === "number"
      ? raw.expires_at * 1000
      : Date.now() + (typeof raw.expires_in === "number" ? raw.expires_in : 3600) * 1000;

  return {
    accessToken,
    refreshToken,
    expiresAt,
    user: { id: userId, email: typeof raw.user?.email === "string" ? raw.user.email : null },
  };
}

/* ------------------------------------------------------------------------------------------------
 * Session storage (AsyncStorage) — the session survives app restarts and is refreshed on demand.
 * ---------------------------------------------------------------------------------------------- */

export async function getStoredSession(): Promise<SupabaseSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SUPABASE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SupabaseSession> | null;
    if (!parsed || typeof parsed !== "object") return null;
    const user = parsed.user as Partial<SupabaseUser> | undefined;
    if (
      typeof parsed.accessToken !== "string" ||
      typeof parsed.refreshToken !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      !user ||
      typeof user.id !== "string"
    ) {
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAt: parsed.expiresAt,
      user: { id: user.id, email: typeof user.email === "string" ? user.email : null },
    };
  } catch {
    return null;
  }
}

export async function persistSession(session: SupabaseSession): Promise<void> {
  try {
    await AsyncStorage.setItem(SUPABASE_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage may be unavailable (private mode). The in-memory session still works.
  }
}

export async function clearStoredSession(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SUPABASE_SESSION_STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/* ------------------------------------------------------------------------------------------------
 * Auth (GoTrue REST)
 * ---------------------------------------------------------------------------------------------- */

export async function requestSignUp(
  email: string,
  password: string,
): Promise<{ session: SupabaseSession | null; needsEmailConfirmation: boolean }> {
  const raw = await request<RawAuthResponse>("/auth/v1/signup", {
    method: "POST",
    body: { email: email.trim(), password },
  });
  const session = toSession(raw);
  if (session) await persistSession(session);
  return { session, needsEmailConfirmation: !session };
}

export async function requestSignIn(email: string, password: string): Promise<SupabaseSession> {
  const raw = await request<RawAuthResponse>("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email: email.trim(), password },
  });
  const session = toSession(raw);
  if (!session) {
    throw new SupabaseError("로그인 응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.", 0, "invalid_response");
  }
  await persistSession(session);
  return session;
}

export async function refreshSession(session: SupabaseSession): Promise<SupabaseSession> {
  const raw = await request<RawAuthResponse>("/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    body: { refresh_token: session.refreshToken },
  });
  const next = toSession(raw);
  if (!next) {
    throw new SupabaseError("로그인 시간이 끝났어요. 다시 로그인해 주세요.", 401, "refresh_failed");
  }
  await persistSession(next);
  return next;
}

/** Restores a saved session, refreshing it when it is about to expire. */
export async function restoreSession(): Promise<SupabaseSession | null> {
  const stored = await getStoredSession();
  if (!stored) return null;
  if (stored.expiresAt - Date.now() > 60_000) return stored;
  try {
    return await refreshSession(stored);
  } catch {
    await clearStoredSession();
    return null;
  }
}

async function ensureSession(session: SupabaseSession): Promise<SupabaseSession> {
  if (session.expiresAt - Date.now() > 60_000) return session;
  try {
    return await refreshSession(session);
  } catch {
    throw new SupabaseError("로그인 시간이 끝났어요. 다시 로그인해 주세요.", 401, "session_expired");
  }
}

export async function requestSignOut(session: SupabaseSession | null): Promise<void> {
  if (session) {
    try {
      await request<null>("/auth/v1/logout", { method: "POST", accessToken: session.accessToken });
    } catch {
      // The local session is cleared even when the server call fails.
    }
  }
  await clearStoredSession();
}

export async function fetchCurrentUser(session: SupabaseSession): Promise<SupabaseUser> {
  const fresh = await ensureSession(session);
  const raw = await request<{ id?: string; email?: string | null }>("/auth/v1/user", {
    accessToken: fresh.accessToken,
  });
  if (!raw || typeof raw.id !== "string") {
    throw new SupabaseError("계정 정보를 불러오지 못했어요.", 0, "invalid_response");
  }
  return { id: raw.id, email: typeof raw.email === "string" ? raw.email : null };
}

/* ------------------------------------------------------------------------------------------------
 * Learning state (PostgREST)
 * ---------------------------------------------------------------------------------------------- */

export type RemoteLearningState = {
  /** `state` column of the signed-in user, or null when the account has no row yet. */
  state: Record<string, unknown> | null;
  /** Session that should replace the caller's copy (may carry a refreshed token). */
  session: SupabaseSession;
};

export async function fetchLearningState(session: SupabaseSession): Promise<RemoteLearningState> {
  const fresh = await ensureSession(session);
  const query = `select=state&user_id=eq.${encodeURIComponent(fresh.user.id)}&limit=1`;
  const rows = await request<Array<{ state?: unknown }>>(
    `/rest/v1/${SUPABASE_STATE_TABLE}?${query}`,
    { accessToken: fresh.accessToken },
  );
  const first = Array.isArray(rows) ? rows[0] : null;
  const state =
    first && typeof first.state === "object" && first.state !== null
      ? (first.state as Record<string, unknown>)
      : null;
  return { state, session: fresh };
}

export async function saveLearningState(
  session: SupabaseSession,
  state: Record<string, unknown>,
): Promise<SupabaseSession> {
  const fresh = await ensureSession(session);
  await request<null>(`/rest/v1/${SUPABASE_STATE_TABLE}?on_conflict=user_id`, {
    method: "POST",
    accessToken: fresh.accessToken,
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: { user_id: fresh.user.id, state, updated_at: new Date().toISOString() },
  });
  return fresh;
}

/* ------------------------------------------------------------------------------------------------
 * User-facing messages
 * ---------------------------------------------------------------------------------------------- */

export function describeAuthError(error: unknown): string {
  if (error instanceof SupabaseError) {
    switch (error.code) {
      case "invalid_credentials":
        return "이메일 또는 비밀번호가 맞지 않아요.";
      case "email_not_confirmed":
        return "이메일 확인이 아직 안 됐어요. 받은 메일의 확인 링크를 눌러 주세요.";
      case "user_already_exists":
      case "email_exists":
        return "이미 가입된 이메일이에요. 로그인 탭에서 들어와 주세요.";
      case "weak_password":
        return "비밀번호가 너무 쉬워요. 6자 이상으로 정해 주세요.";
      case "over_email_send_rate_limit":
      case "over_request_rate_limit":
      case "over_request_rate_limit_anonymous":
        return "요청이 너무 잦아요. 잠깐 뒤에 다시 시도해 주세요.";
      case "signup_disabled":
        return "지금은 새 가입을 받지 않고 있어요.";
      case "session_expired":
      case "refresh_failed":
        return "로그인 시간이 끝났어요. 다시 로그인해 주세요.";
      case "not_configured":
        return "서버 로그인이 아직 설정되지 않았어요.";
      case "network":
        return "인터넷 연결을 확인해 주세요.";
      default:
        break;
    }
    if (error.status === 400 || error.status === 401 || error.status === 422) {
      return "이메일과 비밀번호를 다시 확인해 주세요.";
    }
    if (error.status >= 500) {
      return "서버가 잠시 불안정해요. 조금 뒤에 다시 시도해 주세요.";
    }
    return error.message;
  }
  return "잠시 후 다시 시도해 주세요.";
}
