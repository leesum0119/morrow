import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { palette, PrimaryButton } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import { LEVELS, levelMeta, type Language, type LevelId } from "@/constants/learning-data";
import { getStreak, getTotalStudyMinutes } from "@/lib/learning-stats";
import { useLearning } from "@/lib/learning-store";
import { isSupabaseConfigured } from "@/lib/supabase";
import { type ThemeMode, useThemeContext } from "@/lib/theme-provider";

const themeOptions: { mode: ThemeMode; label: string; description: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { mode: "system", label: "기기 설정", description: "휴대폰의 밝기 설정을 따라가요", icon: "brightness-6" },
  { mode: "light", label: "라이트", description: "밝고 산뜻한 Morrow", icon: "light-mode" },
  { mode: "dark", label: "다크", description: "눈이 편한 어두운 화면", icon: "dark-mode" },
];

export default function SettingsScreen() {
  const {
    state,
    profile,
    levels,
    setName,
    setLevel,
    resetProgress,
    authUser,
    isLoggedIn,
    authLoading,
    syncStatus,
    syncMessage,
    signOut,
    syncNow,
  } = useLearning();
  const { themeMode, colorScheme, setThemeMode } = useThemeContext();
  const [nameInput, setNameInput] = useState(profile.name || "");
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const cloudConfigured = isSupabaseConfigured();

  const displayName = profile.name.trim() || "학습자";
  const initial = displayName.slice(0, 1).toUpperCase();
  const streak = getStreak(state);
  const totalMinutes = getTotalStudyMinutes(state);

  const handleSaveName = () => {
    setName(nameInput.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetProgress();
    setConfirmReset(false);
  };

  const handleSignOut = async () => {
    if (!confirmSignOut) {
      setConfirmSignOut(true);
      setTimeout(() => setConfirmSignOut(false), 4000);
      return;
    }
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  };

  const syncLabel = !isLoggedIn
    ? cloudConfigured
      ? "로그인하면 서버에도 저장돼요"
      : "이 기기에만 저장 중"
    : syncStatus === "syncing"
      ? "서버에 저장하는 중…"
      : syncStatus === "error"
        ? (syncMessage ?? "서버 저장에 실패했어요")
        : syncStatus === "synced"
          ? "서버와 동기화됨"
          : "서버 연결 대기 중";

  const renderLevelPicker = (lang: Language, label: string, flag: string) => (
    <View style={styles.levelBlock}>
      <Text style={styles.levelLang}>{flag} {label} 현재 레벨</Text>
      <View style={styles.levelChips}>
        {LEVELS.map((lv: LevelId) => {
          const selected = levels[lang] === lv;
          return (
            <Pressable
              key={lv}
              onPress={() => setLevel(lang, lv)}
              style={[styles.levelChip, selected && styles.levelChipSelected]}
            >
              <Text style={[styles.levelChipText, selected && styles.levelChipTextSelected]}>
                {levelMeta[lv].label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={21} color={palette.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>MORROW</Text>
            <Text style={styles.title}>내 설정</Text>
          </View>
          <View style={styles.headerIcon}>
            <MaterialIcons name="tune" size={20} color={palette.purple} />
          </View>
        </View>

        <View style={styles.accountCard}>
          <View style={styles.accountAvatar}>
            <Text style={styles.accountInitial}>{initial}</Text>
          </View>
          <View style={styles.accountCopy}>
            <Text style={styles.accountName}>{displayName}님</Text>
            <Text style={styles.accountEmail}>
              연속 {streak}일 · 누적 {totalMinutes}분 · {isLoggedIn ? "계정에 저장 중" : "기기 자동 저장 중"}
            </Text>
          </View>
          <MaterialIcons name="verified" size={22} color={palette.mintDark} />
        </View>

        <Text style={styles.sectionTitle}>계정 · 동기화</Text>
        <View style={styles.profileCard}>
          {authLoading ? (
            <Text style={styles.syncHint}>로그인 상태를 확인하고 있어요…</Text>
          ) : isLoggedIn ? (
            <>
              <View style={styles.accountRow}>
                <View style={styles.syncIcon}>
                  <MaterialIcons
                    name={syncStatus === "error" ? "cloud-off" : syncStatus === "syncing" ? "cloud-sync" : "cloud-done"}
                    size={19}
                    color={syncStatus === "error" ? palette.coralDark : palette.purple}
                  />
                </View>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountEmailText}>{authUser?.email ?? "이메일 계정으로 로그인됨"}</Text>
                  <Text style={styles.syncHint}>{syncLabel}</Text>
                </View>
              </View>
              {syncStatus === "error" ? (
                <Pressable onPress={() => void syncNow()} style={styles.syncRetryButton}>
                  <MaterialIcons name="refresh" size={16} color={palette.purple} />
                  <Text style={styles.syncRetryText}>다시 동기화</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => void handleSignOut()}
                disabled={signingOut}
                style={[styles.signOutButton, confirmSignOut && styles.signOutButtonArmed]}
              >
                <MaterialIcons name="logout" size={17} color={confirmSignOut ? "#FFFFFF" : palette.coralDark} />
                <Text style={[styles.signOutText, confirmSignOut && styles.signOutTextArmed]}>
                  {signingOut ? "로그아웃 중…" : confirmSignOut ? "한 번 더 누르면 로그아웃돼요" : "로그아웃"}
                </Text>
              </Pressable>
              <Text style={styles.syncHint}>
                학습 기록은 이 기기에도 남아 있어요. 로그아웃해도 게스트 기록으로 이어집니다.
              </Text>
            </>
          ) : cloudConfigured ? (
            <>
              <Text style={styles.syncHint}>이메일로 로그인하면 진도·연속 학습일이 서버에 저장되고, 다른 기기에서도 이어서 학습할 수 있어요.</Text>
              <PrimaryButton
                label="이메일로 로그인 / 회원가입"
                icon="login"
                onPress={() => router.push("/login")}
                style={styles.accountLoginButton}
              />
            </>
          ) : (
            <Text style={styles.syncHint}>
              서버 로그인은 Supabase 설정 뒤에 켜져요. 지금은 학습 기록이 이 기기에만 저장되고 있어요.
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>내 프로필</Text>
        <View style={styles.profileCard}>
          <Text style={styles.fieldLabel}>이름 / 닉네임</Text>
          <View style={styles.nameRow}>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="이름을 입력하세요"
              placeholderTextColor={palette.muted}
              style={styles.nameInput}
              maxLength={20}
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <PrimaryButton
              label={savedNotice ? "저장됨" : "저장"}
              onPress={handleSaveName}
              style={styles.saveButton}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>언어별 내 레벨</Text>
        <View style={styles.profileCard}>
          {renderLevelPicker("chinese", "중국어", "🇨🇳")}
          <View style={styles.divider} />
          {renderLevelPicker("english", "영어", "🇺🇸")}
          <Text style={styles.levelHint}>레벨 테스트를 풀면 자동으로 바뀌고, 여기서 직접 바꿀 수도 있어요.</Text>
        </View>

        <Text style={styles.sectionTitle}>화면 테마</Text>
        <View style={styles.themeCard}>
          {themeOptions.map((option) => {
            const selected = option.mode === themeMode;
            return (
              <Pressable
                key={option.mode}
                onPress={() => setThemeMode(option.mode)}
                style={[styles.themeOption, selected && styles.themeOptionSelected]}
              >
                <View style={[styles.themeIcon, selected && styles.themeIconSelected]}>
                  <MaterialIcons name={option.icon} size={19} color={selected ? "#FFFFFF" : palette.purple} />
                </View>
                <View style={styles.themeCopy}>
                  <Text style={[styles.themeLabel, selected && styles.themeLabelSelected]}>{option.label}</Text>
                  <Text style={styles.themeDescription}>{option.description}</Text>
                </View>
                <MaterialIcons
                  name={selected ? "radio-button-checked" : "radio-button-unchecked"}
                  size={21}
                  color={selected ? palette.purple : palette.muted}
                />
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.themeHint}>
          현재 화면: {colorScheme === "dark" ? "다크" : "라이트"} · 선택한 테마는 이 기기에 저장돼요.
        </Text>

        <Pressable onPress={handleReset} style={styles.resetButton}>
          <MaterialIcons name="restart-alt" size={18} color={palette.coralDark} />
          <Text style={styles.resetText}>
            {confirmReset ? "한 번 더 누르면 학습 기록이 초기화돼요" : "학습 진도·연속 기록 초기화"}
          </Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 42 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  backButton: { width: 42, height: 42, borderRadius: 15, backgroundColor: palette.paper, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: palette.line },
  headerCopy: { flex: 1, marginLeft: 12 },
  eyebrow: { color: palette.purple, fontSize: 11, letterSpacing: 1.2, fontWeight: "900" },
  title: { color: palette.ink, fontSize: 27, lineHeight: 32, fontWeight: "900", marginTop: 4 },
  headerIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: palette.lavender, alignItems: "center", justifyContent: "center" },
  accountCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: palette.paper, borderRadius: 21, borderWidth: 1, borderColor: palette.line, padding: 16 },
  accountAvatar: { width: 50, height: 50, borderRadius: 18, backgroundColor: palette.yellow, borderWidth: 2, borderColor: "#FFE6A0", alignItems: "center", justifyContent: "center" },
  accountInitial: { color: palette.yellowDark, fontSize: 19, fontWeight: "900" },
  accountCopy: { flex: 1 },
  accountName: { color: palette.ink, fontSize: 15, fontWeight: "900" },
  accountEmail: { color: palette.muted, fontSize: 12, fontWeight: "600", marginTop: 4 },
  accountRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  syncIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: palette.lavender, alignItems: "center", justifyContent: "center" },
  accountEmailText: { color: palette.ink, fontSize: 14, fontWeight: "900" },
  syncHint: { color: palette.muted, fontSize: 11, lineHeight: 16, fontWeight: "600", marginTop: 4 },
  accountLoginButton: { marginTop: 14 },
  syncRetryButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: palette.purple, backgroundColor: palette.lavender },
  syncRetryText: { color: palette.purple, fontSize: 12, fontWeight: "800" },
  signOutButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 14, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: palette.coral, backgroundColor: palette.background },
  signOutButtonArmed: { backgroundColor: palette.coralDark, borderColor: palette.coralDark },
  signOutText: { color: palette.coralDark, fontSize: 13, fontWeight: "800" },
  signOutTextArmed: { color: "#FFFFFF" },
  sectionTitle: { color: palette.ink, fontSize: 16, fontWeight: "900", marginTop: 26, marginBottom: 10 },
  profileCard: { backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.line, borderRadius: 21, padding: 16 },
  fieldLabel: { color: palette.ink, fontSize: 13, fontWeight: "800", marginBottom: 8 },
  nameRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  nameInput: { flex: 1, height: 46, borderRadius: 14, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.background, paddingHorizontal: 14, color: palette.ink, fontSize: 14, fontWeight: "700" },
  saveButton: { minWidth: 78, height: 46 },
  levelBlock: { gap: 8 },
  levelLang: { color: palette.ink, fontSize: 13, fontWeight: "900" },
  levelChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  levelChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.background },
  levelChipSelected: { backgroundColor: palette.purple, borderColor: palette.purple },
  levelChipText: { color: palette.muted, fontSize: 12, fontWeight: "800" },
  levelChipTextSelected: { color: "#FFFFFF" },
  divider: { height: 1, backgroundColor: palette.line, marginVertical: 14 },
  levelHint: { color: palette.muted, fontSize: 11, fontWeight: "600", marginTop: 12 },
  themeCard: { backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.line, borderRadius: 21, paddingHorizontal: 13 },
  themeOption: { minHeight: 70, flexDirection: "row", alignItems: "center", gap: 11, borderBottomWidth: 1, borderBottomColor: palette.line },
  themeOptionSelected: { backgroundColor: palette.lavender, marginHorizontal: -13, paddingHorizontal: 13, borderRadius: 17, borderBottomColor: "transparent" },
  themeIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: palette.lavender, alignItems: "center", justifyContent: "center" },
  themeIconSelected: { backgroundColor: palette.purple },
  themeCopy: { flex: 1 },
  themeLabel: { color: palette.ink, fontSize: 13, fontWeight: "900" },
  themeLabelSelected: { color: palette.purpleDark },
  themeDescription: { color: palette.muted, fontSize: 11, fontWeight: "600", marginTop: 3 },
  themeHint: { color: palette.muted, fontSize: 11, fontWeight: "600", marginTop: 10 },
  resetButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 22, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: palette.coral, backgroundColor: palette.paper },
  resetText: { color: palette.coralDark, fontSize: 13, fontWeight: "800" },
});
