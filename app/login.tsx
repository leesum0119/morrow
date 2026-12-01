import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { PrimaryButton, useLingoPalette, type LingoPalette } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import type { Language } from "@/constants/learning-data";
import { useLearning } from "@/lib/learning-store";
import { describeAuthError, isSupabaseConfigured } from "@/lib/supabase";

type Mode = "signin" | "signup";

export default function LoginScreen() {
  const colors = useLingoPalette();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const {
    profile,
    setName,
    setPreferredLanguage,
    signInWithEmail,
    signUpWithEmail,
    authUser,
  } = useLearning();
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState(authUser?.email ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [nameInput, setNameInput] = useState(profile.name || "");
  const [language, setLanguage] = useState<Language>(profile.preferredLanguage);

  const applyProfileAndGo = () => {
    const trimmed = nameInput.trim();
    if (trimmed) setName(trimmed);
    setPreferredLanguage(language);
    router.replace("/(tabs)");
  };

  const handleEmailAuth = async () => {
    if (busy) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes("@")) {
      setError("이메일 주소를 다시 확인해 주세요.");
      return;
    }
    if (password.length < 6) {
      setError("비밀번호는 6자 이상으로 입력해 주세요.");
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") {
        await signInWithEmail(trimmedEmail, password);
        applyProfileAndGo();
      } else {
        const { needsEmailConfirmation } = await signUpWithEmail(trimmedEmail, password);
        if (needsEmailConfirmation) {
          setMode("signin");
          setPassword("");
          setNotice("가입 확인 메일을 보냈어요. 메일의 확인 링크를 누른 뒤 로그인해 주세요.");
        } else {
          applyProfileAndGo();
        }
      }
    } catch (authError) {
      setError(describeAuthError(authError));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.logoMark}>
          <MaterialIcons name="forum" size={34} color={colors.onPrimary} />
        </View>
        <Text style={styles.brand}>Morrow</Text>
        <Text style={styles.title}>오늘의 한 문장을{`\n`}내일의 자신감으로</Text>
        <Text style={styles.description}>
          로그인하면 진도와 연속 학습일이 서버에 저장돼 다른 기기에서도 그대로 이어져요.
        </Text>

        {configured ? (
          <View style={styles.formCard}>
            <View style={styles.tabRow}>
              <Pressable onPress={() => switchMode("signin")} style={[styles.tab, mode === "signin" && styles.tabActive]}>
                <Text style={[styles.tabText, mode === "signin" && styles.tabTextActive]}>로그인</Text>
              </Pressable>
              <Pressable onPress={() => switchMode("signup")} style={[styles.tab, mode === "signup" && styles.tabActive]}>
                <Text style={[styles.tabText, mode === "signup" && styles.tabTextActive]}>회원가입</Text>
              </Pressable>
            </View>

            <Text style={styles.label}>이메일</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />

            <Text style={[styles.label, { marginTop: 14 }]}>비밀번호</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="6자 이상"
              placeholderTextColor={colors.muted}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleEmailAuth}
            />

            {error ? (
              <View style={styles.errorBox}>
                <MaterialIcons name="error-outline" size={15} color={colors.coralDark} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {notice ? (
              <View style={styles.noticeBox}>
                <MaterialIcons name="mark-email-read" size={15} color={colors.mintDark} />
                <Text style={styles.noticeText}>{notice}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleEmailAuth}
              disabled={busy}
              style={({ pressed }) => [styles.submitButton, pressed && styles.pressed, busy && styles.busy]}
            >
              {busy ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <>
                  <Text style={styles.submitText}>{mode === "signin" ? "로그인" : "회원가입"}</Text>
                  <MaterialIcons name={mode === "signin" ? "login" : "person-add"} size={18} color={colors.onPrimary} />
                </>
              )}
            </Pressable>

            <Text style={styles.formHint}>
              {mode === "signin"
                ? "계정이 없으면 회원가입 탭에서 이메일과 비밀번호만 정하면 돼요."
                : "가입하면 확인 메일이 한 통 와요. 링크를 누르면 바로 쓸 수 있어요."}
            </Text>
          </View>
        ) : (
          <View style={styles.setupCard}>
            <MaterialIcons name="cloud-off" size={20} color={colors.purple} />
            <Text style={styles.setupText}>
              서버 로그인은 아직 설정 전이에요. 지금은 학습 기록이 이 기기에만 저장되고, 게스트로 그대로 시작할 수 있어요.
            </Text>
          </View>
        )}

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>게스트로 시작해도 돼요</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.formCard}>
          <Text style={styles.label}>이름 또는 닉네임 (선택)</Text>
          <TextInput
            value={nameInput}
            onChangeText={setNameInput}
            placeholder="예: 수민"
            placeholderTextColor={colors.muted}
            style={styles.input}
            maxLength={20}
            returnKeyType="done"
            onSubmitEditing={() => applyProfileAndGo()}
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

        <PrimaryButton label="게스트로 바로 시작하기" icon="arrow-forward" onPress={applyProfileAndGo} style={styles.loginButton} />

        <Text style={styles.guestNote}>게스트 기록은 이 기기에만 남아요. 나중에 로그인해도 지금 기록은 그대로 이어져요.</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (colors: LingoPalette) =>
  StyleSheet.create({
  container: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, paddingVertical: 32, maxWidth: 460, width: "100%", alignSelf: "center" },
  logoMark: { width: 72, height: 72, borderRadius: 25, backgroundColor: colors.purple, alignItems: "center", justifyContent: "center", shadowColor: colors.purple, shadowOpacity: 0.24, shadowRadius: 18, shadowOffset: { width: 0, height: 9 }, elevation: 5 },
  brand: { color: colors.purple, fontSize: 18, fontWeight: "900", marginTop: 14, letterSpacing: 0.5 },
  title: { color: colors.ink, fontSize: 27, lineHeight: 34, fontWeight: "900", textAlign: "center", marginTop: 22 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 20, fontWeight: "600", textAlign: "center", maxWidth: 330, marginTop: 10 },
  formCard: { alignSelf: "stretch", backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 22, padding: 18, marginTop: 20 },
  tabRow: { flexDirection: "row", gap: 6, backgroundColor: colors.background, borderRadius: 14, padding: 4, marginBottom: 18 },
  tab: { flex: 1, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  tabActive: { backgroundColor: colors.purple },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: "800" },
  tabTextActive: { color: colors.onPrimary },
  label: { color: colors.ink, fontSize: 13, fontWeight: "900", marginBottom: 8 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, paddingHorizontal: 14, color: colors.ink, fontSize: 15, fontWeight: "700" },
  errorBox: { flexDirection: "row", alignItems: "flex-start", gap: 7, backgroundColor: colors.coral, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 11, marginTop: 14 },
  errorText: { flex: 1, color: colors.coralDark, fontSize: 12, lineHeight: 17, fontWeight: "700" },
  noticeBox: { flexDirection: "row", alignItems: "flex-start", gap: 7, backgroundColor: colors.mint, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 11, marginTop: 14 },
  noticeText: { flex: 1, color: colors.mintDark, fontSize: 12, lineHeight: 17, fontWeight: "700" },
  submitButton: { minHeight: 50, borderRadius: 16, backgroundColor: colors.purple, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 20, marginTop: 16 },
  submitText: { color: colors.onPrimary, fontSize: 15, fontWeight: "900" },
  pressed: { opacity: 0.82 },
  busy: { opacity: 0.7 },
  formHint: { color: colors.muted, fontSize: 11, lineHeight: 16, fontWeight: "600", marginTop: 12 },
  setupCard: { alignSelf: "stretch", flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: colors.lavender, borderRadius: 18, padding: 15, marginTop: 20 },
  setupText: { flex: 1, color: colors.purpleDark, fontSize: 12, lineHeight: 18, fontWeight: "700" },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "stretch", marginTop: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  langRow: { flexDirection: "row", gap: 10 },
  langButton: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  langButtonSelected: { backgroundColor: colors.lavender, borderColor: colors.purple },
  langEmoji: { fontSize: 17 },
  langText: { color: colors.muted, fontSize: 14, fontWeight: "800" },
  langTextSelected: { color: colors.purpleDark },
  loginButton: { alignSelf: "stretch", marginTop: 20 },
  guestNote: { color: colors.muted, fontSize: 11, lineHeight: 16, fontWeight: "600", textAlign: "center", marginTop: 12, maxWidth: 320 },
});
