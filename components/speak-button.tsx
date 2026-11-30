import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { useLingoPalette } from "@/components/lingo-ui";
import type { Language } from "@/constants/learning-data";
import { SPEECH_RATES, getSpeechLanguageLabel, speakText } from "@/lib/speech";

type SpeakTone = "light" | "onPurple" | "ghost";

type SpeakButtonProps = {
  text: string;
  language: Language;
  /** 0.9 = normal, 0.55 = slow */
  rate?: number;
  label?: string;
  tone?: SpeakTone;
  iconSize?: number;
  style?: ViewStyle;
};

export function SpeakButton({
  text,
  language,
  rate = SPEECH_RATES.normal,
  label,
  tone = "light",
  iconSize = 18,
  style,
}: SpeakButtonProps) {
  const colors = useLingoPalette();
  const [unsupported, setUnsupported] = useState(false);

  const foreground =
    tone === "onPurple" ? "#FFFFFF" : tone === "ghost" ? colors.purple : colors.purple;
  const background = tone === "onPurple" ? "#FFFFFF2E" : tone === "ghost" ? "transparent" : colors.lavender;
  const visibleLabel = unsupported ? (Platform.OS === "web" ? "소리 미지원" : "발음은 웹에서") : label;
  const accessibilityLabel = `${getSpeechLanguageLabel(language)} 발음 듣기`;

  return (
    <View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={unsupported ? "이 기기에서는 웹 버전에서 발음을 들을 수 있어요" : undefined}
        onPress={() => {
          const started = speakText(text, language, rate);
          setUnsupported(!started);
        }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: background,
            borderColor: tone === "ghost" ? colors.line : "transparent",
            borderWidth: tone === "ghost" ? 1 : 0,
          },
          pressed && styles.pressed,
        ]}
      >
        <MaterialIcons name={unsupported ? "volume-off" : "volume-up"} size={iconSize} color={foreground} />
        {visibleLabel ? (
          <Text numberOfLines={1} style={[styles.label, { color: foreground }]}>
            {visibleLabel}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 13,
  },
  label: { fontSize: 11, fontWeight: "900" },
  pressed: { opacity: 0.72 },
});
