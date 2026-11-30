import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { palette, PrimaryButton } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import type { Language } from "@/constants/learning-data";
import { useLearning } from "@/lib/learning-store";

export default function LoginScreen() {
  const { profile, setName, setPreferredLanguage } = useLearning();
  const [nameInput, setNameInput] = useState(profile.name || "");
  const [language, setLanguage] = useState<Language>(profile.preferredLanguage);

  const handleStart = () => {
    const trimmed = nameInput.trim();
    if (trimmed) {
      setName(trimmed);
    }
    setPreferredLanguage(language);
    router.replace("/(tabs)");
  };

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.logoMark}>
          <MaterialIcons name="forum" size={34} color="#FFFFFF" />
        </View>
        <Text style={styles.brand}>Morrow</Text>
        <Text style={styles.title}>오늘의 한 문장을{`\n`}내일의 자신감으로</Text>
        <Text style={styles.description}>내 이름과 학습 언어를 정하면 진도와 연속 학습일이 기기에 바로 저장돼요.</Text>

        <View style={styles.formCard}>
          <Text style={styles.label}>이름 또는 닉네임</Text>
          <TextInput
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="예: 수민"
            placeholderTextColor={palette.muted}
            style={styles.input}
            maxLength={20}
            returnKeyType="done"
            onSubmitEditing={handleStart}
          />

          <Text style={[styles.label, { marginTop: 16 }]}>먼저 공부할 언어</Text>
          <View style={styles.langRow}>
            <Pressable
              onPress={() => setLanguage("chinese")}
              style={[styles.langButton, language === "chinese" && styles.langButtonSelected]}
            >
              <Text style={styles.langEmoji}>🇨🇳</Text>
              <Text style={[styles.langText, language === "chinese" && styles.langTextSelected]}>중국어</Text>
            </Pressable>
            <Pressable
              onPress={() => setLanguage("english")}
              style={[styles.langButton, language === "english" && styles.langButtonSelected]}
            >
              <Text style={styles.langEmoji}>🇺🇸</Text>
              <Text style={[styles.langText, language === "english" && styles.langTextSelected]}>영어</Text>
            </Pressable>
          </View>
        </View>

        <PrimaryButton label="내 맞춤 학습 시작하기" icon="arrow-forward" onPress={handleStart} style={styles.loginButton} />

        <Pressable onPress={() => router.replace("/(tabs)")} style={styles.guestButton}>
          <Text style={styles.guestText}>바로 둘러보기</Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingVertical: 32, maxWidth: 460, width: "100%", alignSelf: "center" },
  logoMark: { width: 72, height: 72, borderRadius: 25, backgroundColor: palette.purple, alignItems: "center", justifyContent: "center", shadowColor: palette.purple, shadowOpacity: 0.24, shadowRadius: 18, shadowOffset: { width: 0, height: 9 }, elevation: 5 },
  brand: { color: palette.purple, fontSize: 18, fontWeight: "900", marginTop: 14, letterSpacing: 0.5 },
  title: { color: palette.ink, fontSize: 27, lineHeight: 34, fontWeight: "900", textAlign: "center", marginTop: 22 },
  description: { color: palette.muted, fontSize: 13, lineHeight: 20, fontWeight: "600", textAlign: "center", maxWidth: 330, marginTop: 10 },
  formCard: { alignSelf: "stretch", backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.line, borderRadius: 22, padding: 18, marginTop: 24 },
  label: { color: palette.ink, fontSize: 13, fontWeight: "900", marginBottom: 8 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.background, paddingHorizontal: 14, color: palette.ink, fontSize: 15, fontWeight: "700" },
  langRow: { flexDirection: "row", gap: 10 },
  langButton: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.background, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  langButtonSelected: { backgroundColor: palette.lavender, borderColor: palette.purple },
  langEmoji: { fontSize: 17 },
  langText: { color: palette.muted, fontSize: 14, fontWeight: "800" },
  langTextSelected: { color: palette.purpleDark },
  loginButton: { alignSelf: "stretch", marginTop: 20 },
  guestButton: { paddingVertical: 14, paddingHorizontal: 18, marginTop: 6 },
  guestText: { color: palette.muted, fontSize: 13, fontWeight: "800" },
});
