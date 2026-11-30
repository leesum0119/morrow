import { useCallback, useMemo } from "react";

import type { Language } from "@/constants/learning-data";
import { useLearning } from "@/lib/learning-store";

/**
 * The app has no account server anymore: the learner is whoever this device
 * says they are. Everything is stored locally, so a failed remote session can
 * never leave the home screen stuck on "학습자".
 */
export type LocalUser = {
  id: "local";
  name: string;
  preferredLanguage: Language;
  loginMethod: "local";
  lastSignedIn: Date;
};

export function useAuth(_options?: { autoFetch?: boolean }) {
  const { profile, ready, setName, setPreferredLanguage } = useLearning();

  const user = useMemo<LocalUser | null>(
    () =>
      profile.name.trim()
        ? {
            id: "local",
            name: profile.name,
            preferredLanguage: profile.preferredLanguage,
            loginMethod: "local",
            lastSignedIn: new Date(),
          }
        : null,
    [profile.name, profile.preferredLanguage],
  );

  const refresh = useCallback(async () => {
    // Nothing to fetch — the profile lives in AsyncStorage and is already in sync.
  }, []);

  const logout = useCallback(async () => {
    setName("");
  }, [setName]);

  return {
    user,
    profile,
    loading: !ready,
    error: null as Error | null,
    isAuthenticated: Boolean(user),
    refresh,
    logout,
    setName,
    setPreferredLanguage,
  };
}
