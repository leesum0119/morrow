/**
 * Thin re-exports so consumers don't need to know about internal theme plumbing.
 * Full implementation lives in lib/_core/theme.ts.
 */
export {
  ACCENTS,
  Colors,
  DEFAULT_ACCENT,
  Fonts,
  Palettes,
  SchemeColors,
  ThemeColors,
  accentMeta,
  getPalette,
  isAccentId,
  type AccentId,
  type AccentOption,
  type ColorScheme,
  type LingoPalette,
  type ThemeColorPalette,
} from "@/lib/_core/theme";
