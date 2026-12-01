import { Platform } from "react-native";

import themeConfig from "@/theme.config";

export type ColorScheme = "light" | "dark";

/**
 * 색상 테마(액센트). 화면의 밝기(라이트/다크)와 별개로 고를 수 있다.
 * - mint   : 시원한 민트 (기본, 상쾌한 느낌)
 * - ocean  : 맑은 블루
 * - violet : 처음 만들 때의 보라
 */
export type AccentId = "mint" | "ocean" | "violet";

/**
 * 화면에 쓰는 색 토큰.
 *
 * 이름 중 `purple` 계열은 예전 보라 테마에서 쓰던 이름을 그대로 둔 것이고,
 * 지금은 "이 테마의 대표 색(primary)" 자리를 뜻한다. 액센트를 바꾸면
 * `purple`, `purpleDark`, `lavender`가 그 테마의 색으로 함께 바뀐다.
 */
export type LingoPalette = {
  background: string;
  paper: string;
  ink: string;
  muted: string;
  /** 대표 색 */
  purple: string;
  /** 대표 색의 진한 톤(누르는 상태, 강조 글자) */
  purpleDark: string;
  /** 대표 색의 아주 옅은 배경 */
  lavender: string;
  /** 대표 색 배경 위의 글자 */
  onPrimary: string;
  /** 대표 색 배경 위의 보조 글자 */
  onPrimarySoft: string;
  /** 대표 색 배경 위의 흐린 글자 */
  onPrimaryFaint: string;
  /** 보조 강조 표면(시원한 톤) */
  mint: string;
  /** 보조 강조 표면 위의 글자 */
  mintDark: string;
  yellow: string;
  yellowDark: string;
  coral: string;
  coralDark: string;
  line: string;
  /** 선택된 항목처럼 아주 옅게 깔리는 배경 */
  subtle: string;
  /** 진행 막대의 트랙 */
  highlight: string;
  /** 반전 카드(진한 요약 카드) 배경 */
  contrast: string;
  contrastText: string;
  contrastMuted: string;
};

export type AccentOption = {
  id: AccentId;
  label: string;
  description: string;
  /** 설정 화면에서 보여줄 대표 색 */
  swatch: string;
  swatchSoft: string;
};

export const ACCENTS: AccentOption[] = [
  {
    id: "mint",
    label: "상쾌한 민트",
    description: "물빛 민트와 하늘색으로 맑게",
    swatch: "#0F9E86",
    swatchSoft: "#DCF3EC",
  },
  {
    id: "ocean",
    label: "맑은 블루",
    description: "파란 하늘 같은 시원한 톤",
    swatch: "#2B72E8",
    swatchSoft: "#DDE9FF",
  },
  {
    id: "violet",
    label: "보라 (처음 테마)",
    description: "익숙한 보랏빛 톤",
    swatch: "#7657E8",
    swatchSoft: "#EEE9FF",
  },
];

export const DEFAULT_ACCENT: AccentId = "mint";

const SHARED_LIGHT = {
  yellow: "#FFF2C8",
  yellowDark: "#8A5909",
  coral: "#FFE2DB",
  coralDark: "#A2412C",
};

const SHARED_DARK = {
  yellow: "#3A3218",
  yellowDark: "#FFD580",
  coral: "#3A2226",
  coralDark: "#FF9F92",
};

export const Palettes: Record<AccentId, Record<ColorScheme, LingoPalette>> = {
  mint: {
    light: {
      background: "#F5FCFA",
      paper: "#FFFFFF",
      ink: "#16302A",
      muted: "#587A71",
      purple: "#0A8069",
      purpleDark: "#075E4D",
      lavender: "#DCF3EC",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "#E2FAF2",
      onPrimaryFaint: "#F0FDF9",
      mint: "#DCEEFB",
      mintDark: "#146C90",
      ...SHARED_LIGHT,
      line: "#E1F0EC",
      subtle: "#F0FAF7",
      highlight: "#D5F0E8",
      contrast: "#17322C",
      contrastText: "#FFFFFF",
      contrastMuted: "#B6CFC8",
    },
    dark: {
      background: "#0C1614",
      paper: "#14211E",
      ink: "#EAF6F1",
      muted: "#9CBCB3",
      purple: "#4BD9BB",
      purpleDark: "#8CECD7",
      lavender: "#17332C",
      onPrimary: "#07211B",
      onPrimarySoft: "#123A31",
      onPrimaryFaint: "#1C4F43",
      mint: "#102C36",
      mintDark: "#7DD8EC",
      ...SHARED_DARK,
      line: "#243530",
      subtle: "#111E1B",
      highlight: "#1C3B34",
      contrast: "#08100E",
      contrastText: "#F2FBF8",
      contrastMuted: "#9DBAB2",
    },
  },
  ocean: {
    light: {
      background: "#F5F9FF",
      paper: "#FFFFFF",
      ink: "#16243A",
      muted: "#5A708F",
      purple: "#2069DC",
      purpleDark: "#17459A",
      lavender: "#DDE9FF",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "#E4EEFF",
      onPrimaryFaint: "#F2F7FF",
      mint: "#DFF3FF",
      mintDark: "#16658F",
      ...SHARED_LIGHT,
      line: "#E1EBF7",
      subtle: "#F1F7FF",
      highlight: "#D6E6FF",
      contrast: "#16243A",
      contrastText: "#FFFFFF",
      contrastMuted: "#B6C4D8",
    },
    dark: {
      background: "#0A1220",
      paper: "#111B2C",
      ink: "#E8F1FB",
      muted: "#9DB2CC",
      purple: "#74ACFF",
      purpleDark: "#B0CEFF",
      lavender: "#152742",
      onPrimary: "#05132A",
      onPrimarySoft: "#12305A",
      onPrimaryFaint: "#1C4478",
      mint: "#102B3D",
      mintDark: "#7FD6F0",
      ...SHARED_DARK,
      line: "#1E2E45",
      subtle: "#0E1827",
      highlight: "#18304F",
      contrast: "#060C16",
      contrastText: "#F2F7FF",
      contrastMuted: "#9AADC5",
    },
  },
  violet: {
    light: {
      background: "#FFFDF9",
      paper: "#FFFFFF",
      ink: "#292334",
      muted: "#776F86",
      purple: "#6A48E0",
      purpleDark: "#4E38A8",
      lavender: "#EEE9FF",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "#EFEAFF",
      onPrimaryFaint: "#F7F4FF",
      mint: "#DDF6EE",
      mintDark: "#1F7A62",
      ...SHARED_LIGHT,
      line: "#F0ECF5",
      subtle: "#F9F7FF",
      highlight: "#EAE4FF",
      contrast: "#292334",
      contrastText: "#FFFFFF",
      contrastMuted: "#BEB8CD",
    },
    dark: {
      background: "#15121F",
      paper: "#242031",
      ink: "#F7F3FF",
      muted: "#B8AEC8",
      purple: "#A591FF",
      purpleDark: "#CBBCFF",
      lavender: "#383052",
      onPrimary: "#140F26",
      onPrimarySoft: "#2B2150",
      onPrimaryFaint: "#3D2F6E",
      mint: "#1C443A",
      mintDark: "#78DCBA",
      ...SHARED_DARK,
      line: "#3B334B",
      subtle: "#1C1729",
      highlight: "#2A2340",
      contrast: "#0E0B16",
      contrastText: "#F7F3FF",
      contrastMuted: "#A9A3B8",
    },
  },
};

export function getPalette(accent: AccentId, scheme: ColorScheme): LingoPalette {
  return (Palettes[accent] ?? Palettes[DEFAULT_ACCENT])[scheme] ?? Palettes[DEFAULT_ACCENT].light;
}

export function isAccentId(value: unknown): value is AccentId {
  return value === "mint" || value === "ocean" || value === "violet";
}

export function accentMeta(accent: AccentId): AccentOption {
  return ACCENTS.find((option) => option.id === accent) ?? ACCENTS[0];
}

/* ------------------------------------------------------------------------------------------------
 * 예전 화면과 NativeWind 클래스가 함께 쓰는 색 정의
 * ---------------------------------------------------------------------------------------------- */

export const ThemeColors = themeConfig.themeColors;

type ThemeColorTokens = typeof ThemeColors;
type ThemeColorName = keyof ThemeColorTokens;
type SchemePalette = Record<ColorScheme, Record<ThemeColorName, string>>;
type SchemePaletteItem = SchemePalette[ColorScheme];

function buildSchemePalette(colors: ThemeColorTokens): SchemePalette {
  const palette: SchemePalette = {
    light: {} as SchemePalette["light"],
    dark: {} as SchemePalette["dark"],
  };

  (Object.keys(colors) as ThemeColorName[]).forEach((name) => {
    const swatch = colors[name];
    palette.light[name] = swatch.light;
    palette.dark[name] = swatch.dark;
  });

  return palette;
}

export const SchemeColors = buildSchemePalette(ThemeColors);

type RuntimePalette = SchemePaletteItem & {
  text: string;
  background: string;
  tint: string;
  icon: string;
  tabIconDefault: string;
  tabIconSelected: string;
  border: string;
};

function buildRuntimePalette(accent: AccentId, scheme: ColorScheme): RuntimePalette {
  const tokens = getPalette(accent, scheme);
  const base = SchemeColors[scheme];
  return {
    ...base,
    background: tokens.background,
    primary: tokens.purple,
    surface: tokens.paper,
    foreground: tokens.ink,
    muted: tokens.muted,
    border: tokens.line,
    text: tokens.ink,
    tint: tokens.purple,
    icon: tokens.muted,
    tabIconDefault: tokens.muted,
    tabIconSelected: tokens.purple,
  };
}

export const Colors = {
  light: buildRuntimePalette(DEFAULT_ACCENT, "light"),
  dark: buildRuntimePalette(DEFAULT_ACCENT, "dark"),
} satisfies Record<ColorScheme, RuntimePalette>;

export type ThemeColorPalette = (typeof Colors)[ColorScheme];

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
