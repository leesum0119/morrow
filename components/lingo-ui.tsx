import { MaterialIcons } from "@expo/vector-icons";
import { ReactNode, useMemo } from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";

import type { LingoPalette } from "@/constants/theme";
import { useThemeContext } from "@/lib/theme-provider";

export type { LingoPalette };

/**
 * 지금 화면의 색 (밝기 + 설정에서 고른 색상 테마).
 * StyleSheet.create에 색을 직접 넣으면 테마를 바꿔도 바뀌지 않으므로,
 * 화면마다 `createStyles(colors)`를 만들어 useMemo로 넘겨 쓴다.
 */
export function useLingoPalette(): LingoPalette {
  return useThemeContext().palette;
}

/** 화면 스타일을 테마 색으로 만드는 공통 형태. */
export function useThemedStyles<T>(factory: (colors: LingoPalette) => T): T {
  const colors = useLingoPalette();
  return useMemo(() => factory(colors), [colors, factory]);
}

export function Sparkle({ color, size = 18 }: { color?: string; size?: number }) {
  const colors = useLingoPalette();
  return (
    <Text style={{ color: color ?? colors.purple, fontSize: size, lineHeight: size + 2 }}>✦</Text>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  action,
  onPress,
}: {
  eyebrow?: string;
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  const colors = useLingoPalette();
  return (
    <View style={styles.sectionHeader}>
      <View>
        {eyebrow ? <Text style={[styles.eyebrow, { color: colors.purple }]}>{eyebrow}</Text> : null}
        <Text style={[styles.sectionTitle, { color: colors.ink }]}>{title}</Text>
      </View>
      {action ? (
        <Pressable onPress={onPress} hitSlop={10}>
          <Text style={[styles.sectionAction, { color: colors.purple }]}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ProgressBar({
  progress,
  color,
  track,
  height = 8,
}: {
  progress: number;
  color?: string;
  track?: string;
  height?: number;
}) {
  const colors = useLingoPalette();
  const clamped = Math.max(0, Math.min(progress, 1));
  return (
    <View style={[styles.progressTrack, { backgroundColor: track ?? colors.highlight, height }]}>
      <View
        style={[
          styles.progressFill,
          { backgroundColor: color ?? colors.purple, width: `${clamped * 100}%`, height },
        ]}
      />
    </View>
  );
}

export function LanguageToggle({
  language,
  onChange,
}: {
  language: "english" | "chinese";
  onChange: (language: "english" | "chinese") => void;
}) {
  const colors = useLingoPalette();
  return (
    <View style={[styles.languageToggle, { backgroundColor: colors.lavender }]}>
      <Pressable
        style={[styles.languageButton, language === "english" && { backgroundColor: colors.paper }]}
        onPress={() => onChange("english")}
      >
        <Text style={styles.languageFlag}>🇺🇸</Text>
        <Text style={[styles.languageText, { color: language === "english" ? colors.ink : colors.muted }]}>
          영어
        </Text>
      </Pressable>
      <Pressable
        style={[styles.languageButton, language === "chinese" && { backgroundColor: colors.paper }]}
        onPress={() => onChange("chinese")}
      >
        <Text style={styles.languageFlag}>🇨🇳</Text>
        <Text style={[styles.languageText, { color: language === "chinese" ? colors.ink : colors.muted }]}>
          중국어
        </Text>
      </Pressable>
    </View>
  );
}

export function IconBadge({
  icon,
  color,
  background,
  size = 44,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  color?: string;
  background?: string;
  size?: number;
}) {
  const colors = useLingoPalette();
  return (
    <View
      style={[
        styles.iconBadge,
        { backgroundColor: background ?? colors.lavender, width: size, height: size, borderRadius: size / 3 },
      ]}
    >
      <MaterialIcons name={icon} size={size * 0.5} color={color ?? colors.purple} />
    </View>
  );
}

export function Pill({
  children,
  color,
  textColor,
}: {
  children: ReactNode;
  color?: string;
  textColor?: string;
}) {
  const colors = useLingoPalette();
  return (
    <View style={[styles.pill, { backgroundColor: color ?? colors.lavender }]}>
      <Text style={[styles.pillText, { color: textColor ?? colors.purpleDark }]}>{children}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof MaterialIcons.glyphMap;
  style?: ViewStyle;
}) {
  const colors = useLingoPalette();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: colors.purple, shadowColor: colors.purple },
        style,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>{label}</Text>
      {icon ? <MaterialIcons name={icon} size={19} color={colors.onPrimary} /> : null}
    </Pressable>
  );
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  description: string;
}) {
  const colors = useLingoPalette();
  return (
    <View style={styles.emptyState}>
      <IconBadge icon={icon} size={56} />
      <Text style={[styles.emptyTitle, { color: colors.ink }]}>{title}</Text>
      <Text style={[styles.emptyDescription, { color: colors.muted }]}>{description}</Text>
    </View>
  );
}

/** 색이 들어가지 않는(테마와 무관한) 스타일만 여기에 둔다. */
const styles = StyleSheet.create({
  sectionHeader: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 14 },
  eyebrow: { fontSize: 12, fontWeight: "800", letterSpacing: 1, marginBottom: 4 },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: "800" },
  sectionAction: { fontSize: 13, fontWeight: "800", marginBottom: 2 },
  progressTrack: { width: "100%", overflow: "hidden", borderRadius: 99 },
  progressFill: { borderRadius: 99 },
  languageToggle: { flexDirection: "row", borderRadius: 16, padding: 4, gap: 4 },
  languageButton: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  languageFlag: { fontSize: 15 },
  languageText: { fontSize: 13, fontWeight: "700" },
  iconBadge: { alignItems: "center", justifyContent: "center" },
  pill: { alignSelf: "flex-start", borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6 },
  pillText: { fontSize: 11, fontWeight: "800" },
  primaryButton: { minHeight: 52, borderRadius: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 20, shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 4 },
  primaryButtonText: { fontSize: 15, fontWeight: "800" },
  pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 36, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: "800", marginTop: 14 },
  emptyDescription: { fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 6 },
});
