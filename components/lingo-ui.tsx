import { MaterialIcons } from "@expo/vector-icons";
import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { useThemeContext } from "@/lib/theme-provider";

export const palette = {
  background: "#FFFDF9",
  paper: "#FFFFFF",
  ink: "#292334",
  muted: "#898497",
  purple: "#7657E8",
  purpleDark: "#5540B6",
  lavender: "#EEE9FF",
  mint: "#DDF6EE",
  mintDark: "#278E72",
  yellow: "#FFF2C8",
  yellowDark: "#B97916",
  coral: "#FFE2DB",
  coralDark: "#C85D4B",
  line: "#F0ECF5",
};

export const darkPalette = {
  background: "#15121F",
  paper: "#242031",
  ink: "#F7F3FF",
  muted: "#B8AEC8",
  purple: "#A18CFF",
  purpleDark: "#7F6BDB",
  lavender: "#383052",
  mint: "#1C443A",
  mintDark: "#65D5B0",
  yellow: "#4D401F",
  yellowDark: "#FFD47B",
  coral: "#4B2D32",
  coralDark: "#FF9B8C",
  line: "#3B334B",
};

export type LingoPalette = typeof palette;

export function useLingoPalette(): LingoPalette {
  const { colorScheme } = useThemeContext();
  return colorScheme === "dark" ? darkPalette : palette;
}

export function Sparkle({ color, size = 18 }: { color?: string; size?: number }) {
  const colors = useLingoPalette();
  return <Text style={{ color: color ?? colors.purple, fontSize: size, lineHeight: size + 2 }}>✦</Text>;
}

export function SectionTitle({ eyebrow, title, action, onPress }: { eyebrow?: string; title: string; action?: string; onPress?: () => void }) {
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

export function ProgressBar({ progress, color = palette.purple, track = palette.lavender, height = 8 }: { progress: number; color?: string; track?: string; height?: number }) {
  return (
    <View style={[styles.progressTrack, { backgroundColor: track, height }]}> 
      <View style={[styles.progressFill, { backgroundColor: color, width: `${Math.max(0, Math.min(progress, 1)) * 100}%`, height }]} />
    </View>
  );
}

export function LanguageToggle({ language, onChange }: { language: "english" | "chinese"; onChange: (language: "english" | "chinese") => void }) {
  const colors = useLingoPalette();
  return (
    <View style={[styles.languageToggle, { backgroundColor: colors.background === palette.background ? "#F6F3FA" : colors.lavender }]}>
      <Pressable style={[styles.languageButton, language === "english" && { backgroundColor: colors.paper }]} onPress={() => onChange("english")}>
        <Text style={styles.languageFlag}>🇺🇸</Text>
        <Text style={[styles.languageText, { color: language === "english" ? colors.ink : colors.muted }]}>영어</Text>
      </Pressable>
      <Pressable style={[styles.languageButton, language === "chinese" && { backgroundColor: colors.paper }]} onPress={() => onChange("chinese")}>
        <Text style={styles.languageFlag}>🇨🇳</Text>
        <Text style={[styles.languageText, { color: language === "chinese" ? colors.ink : colors.muted }]}>중국어</Text>
      </Pressable>
    </View>
  );
}

export function IconBadge({ icon, color = palette.purple, background = palette.lavender, size = 44 }: { icon: keyof typeof MaterialIcons.glyphMap; color?: string; background?: string; size?: number }) {
  return (
    <View style={[styles.iconBadge, { backgroundColor: background, width: size, height: size, borderRadius: size / 3 }]}> 
      <MaterialIcons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export function Pill({ children, color = palette.lavender, textColor = palette.purpleDark }: { children: ReactNode; color?: string; textColor?: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: color }]}> 
      <Text style={[styles.pillText, { color: textColor }]}>{children}</Text>
    </View>
  );
}

export function PrimaryButton({ label, onPress, icon, style }: { label: string; onPress: () => void; icon?: keyof typeof MaterialIcons.glyphMap; style?: ViewStyle }) {
  const colors = useLingoPalette();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.primaryButton, { backgroundColor: colors.purple }, style, pressed && styles.pressed]}>
      <Text style={styles.primaryButtonText}>{label}</Text>
      {icon ? <MaterialIcons name={icon} size={19} color="#FFFFFF" /> : null}
    </Pressable>
  );
}

export function EmptyState({ icon, title, description }: { icon: keyof typeof MaterialIcons.glyphMap; title: string; description: string }) {
  const colors = useLingoPalette();
  return (
    <View style={styles.emptyState}>
      <IconBadge icon={icon} size={56} />
      <Text style={[styles.emptyTitle, { color: colors.ink }]}>{title}</Text>
      <Text style={[styles.emptyDescription, { color: colors.muted }]}>{description}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  sectionHeader: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 14 },
  eyebrow: { color: palette.purple, fontSize: 12, fontWeight: "800", letterSpacing: 1, marginBottom: 4 },
  sectionTitle: { color: palette.ink, fontSize: 20, lineHeight: 26, fontWeight: "800" },
  sectionAction: { color: palette.purple, fontSize: 13, fontWeight: "800", marginBottom: 2 },
  progressTrack: { width: "100%", overflow: "hidden", borderRadius: 99 },
  progressFill: { borderRadius: 99 },
  languageToggle: { flexDirection: "row", backgroundColor: "#F6F3FA", borderRadius: 16, padding: 4, gap: 4 },
  languageButton: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  languageButtonActive: { backgroundColor: palette.paper, shadowColor: "#5D4A8D", shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  languageFlag: { fontSize: 15 },
  languageText: { color: palette.muted, fontSize: 13, fontWeight: "700" },
  languageTextActive: { color: palette.ink },
  iconBadge: { alignItems: "center", justifyContent: "center" },
  pill: { alignSelf: "flex-start", borderRadius: 99, paddingHorizontal: 10, paddingVertical: 6 },
  pillText: { fontSize: 11, fontWeight: "800" },
  primaryButton: { minHeight: 52, borderRadius: 18, backgroundColor: palette.purple, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 20, shadowColor: palette.purple, shadowOpacity: 0.22, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 4 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 36, paddingHorizontal: 24 },
  emptyTitle: { color: palette.ink, fontSize: 17, fontWeight: "800", marginTop: 14 },
  emptyDescription: { color: palette.muted, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 6 },
});
