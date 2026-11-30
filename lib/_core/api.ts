/**
 * The app no longer talks to an account server.
 *
 * Profiles, levels and study history live in AsyncStorage (see
 * `lib/learning-store.tsx`), so nothing here runs on startup and the previous
 * `[API] getMe failed` noise is gone. The exports stay as small offline no-ops
 * so the leftover OAuth callback route still compiles.
 */

export type RemoteUser = {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  loginMethod: string | null;
  lastSignedIn: string;
};

export async function getMe(): Promise<RemoteUser | null> {
  return null;
}

export async function logout(): Promise<void> {
  // Local profiles have nothing to revoke.
}

export async function establishSession(_token: string): Promise<boolean> {
  return false;
}

export async function exchangeOAuthCode(
  _code: string,
  _state: string,
): Promise<{ sessionToken: string; user: any }> {
  throw new Error("Morrow는 이제 외부 로그인 없이 이 기기에 기록을 저장해요.");
}
