import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, View, useColorScheme as useSystemColorScheme } from "react-native";
import { colorScheme as nativewindColorScheme, vars } from "nativewind";

import {
  DEFAULT_ACCENT,
  Palettes,
  SchemeColors,
  getPalette,
  isAccentId,
  type AccentId,
  type ColorScheme,
  type LingoPalette,
} from "@/lib/_core/theme";

export type ThemeMode = "system" | ColorScheme;

type ThemeContextValue = {
  /** 지금 실제로 그려지는 밝기 */
  colorScheme: ColorScheme;
  /** 사용자가 고른 밝기 (system | light | dark) */
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  /** 사용자가 고른 색상 테마 */
  accent: AccentId;
  setAccent: (accent: AccentId) => void;
  /** 현재 밝기 + 색상 테마로 계산된 색 */
  palette: LingoPalette;
};

const THEME_MODE_KEY = "morrow_theme_mode";
const THEME_ACCENT_KEY = "morrow_theme_accent";

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeMode(value: unknown): value is ThemeMode {
  return value === "system" || value === "light" || value === "dark";
}

/** 테마를 바꿀 때 실패해도 앱이 멈추지 않도록 모든 시스템 호출을 감싼다. */
function applyScheme(scheme: ColorScheme, accent: AccentId) {
  const palette = getPalette(accent, scheme);
  try {
    nativewindColorScheme.set(scheme);
  } catch {
    // NativeWind를 아직 못 쓰는 환경(초기 렌더)에서는 다음 렌더에서 다시 시도한다.
  }
  if (typeof document !== "undefined" && document.documentElement) {
    try {
      const root = document.documentElement;
      root.dataset.theme = scheme;
      root.dataset.accent = accent;
      root.classList.toggle("dark", scheme === "dark");
      const variables: Record<string, string> = {
        primary: palette.purple,
        background: palette.background,
        surface: palette.paper,
        foreground: palette.ink,
        muted: palette.muted,
        border: palette.line,
        success: SchemeColors[scheme].success,
        warning: SchemeColors[scheme].warning,
        error: SchemeColors[scheme].error,
      };
      Object.entries(variables).forEach(([token, value]) => {
        root.style.setProperty(`--color-${token}`, value);
      });
    } catch {
      // 브라우저가 아닌 웹 컨테이너에서는 무시한다.
    }
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme: ColorScheme = useSystemColorScheme() === "dark" ? "dark" : "light";
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [accent, setAccentState] = useState<AccentId>(DEFAULT_ACCENT);

  const colorScheme: ColorScheme = themeMode === "system" ? systemScheme : themeMode;
  const palette = getPalette(accent, colorScheme);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    void AsyncStorage.setItem(THEME_MODE_KEY, mode).catch(() => {});
  }, []);

  const setAccent = useCallback((next: AccentId) => {
    setAccentState(next);
    void AsyncStorage.setItem(THEME_ACCENT_KEY, next).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    void AsyncStorage.multiGet([THEME_MODE_KEY, THEME_ACCENT_KEY])
      .then((entries) => {
        if (!active) return;
        const stored = new Map(entries);
        const storedMode = stored.get(THEME_MODE_KEY);
        if (isThemeMode(storedMode)) setThemeModeState(storedMode);
        const storedAccent = stored.get(THEME_ACCENT_KEY);
        if (isAccentId(storedAccent)) setAccentState(storedAccent);
      })
      .catch(() => {
        // 저장소를 못 읽으면 기본 테마로 시작한다.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyScheme(colorScheme, accent);
    try {
      Appearance.setColorScheme?.((themeMode === "system" ? null : colorScheme) as never);
    } catch {
      // 일부 기기에서 지원하지 않으면 화면 색만 바꾼다.
    }
  }, [colorScheme, accent, themeMode]);

  const themeVariables = useMemo(
    () =>
      vars({
        "color-primary": palette.purple,
        "color-background": palette.background,
        "color-surface": palette.paper,
        "color-foreground": palette.ink,
        "color-muted": palette.muted,
        "color-border": palette.line,
        "color-success": SchemeColors[colorScheme].success,
        "color-warning": SchemeColors[colorScheme].warning,
        "color-error": SchemeColors[colorScheme].error,
      }),
    [palette, colorScheme],
  );

  const value = useMemo(
    () => ({
      colorScheme,
      themeMode,
      setThemeMode,
      accent,
      setAccent,
      palette,
    }),
    [colorScheme, themeMode, setThemeMode, accent, setAccent, palette],
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, themeVariables]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemeContext must be used within ThemeProvider");
  }
  return ctx;
}

/** 테마 밖(오류 화면 등)에서도 쓸 수 있는 기본 색. */
export const FALLBACK_PALETTE = Palettes[DEFAULT_ACCENT].light;
