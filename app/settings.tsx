import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { PrimaryButton, useLingoPalette, type LingoPalette } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import { LEVELS, levelMeta, type Language, type LevelId } from "@/constants/learning-data";
import { ACCENTS, DEFAULT_ACCENT, type AccentId } from "@/constants/theme";
import { getStreak, getTotalStudyMinutes } from "@/lib/learning-stats";
import { useLearning } from "@/lib/learning-store";
import { isSupabaseConfigured } from "@/lib/supabase";
import { clearLastCrash, readLastCrash, type CrashEntry } from "@/lib/crash-log";
import { useToday } from "@/hooks/use-today";
import { type ThemeMode, useThemeContext } from "@/lib/theme-provider";

const themeOptions: {
  mode: ThemeMode;
  label: string;
  description: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  { mode: "system", label: "기기 설정", description: "휴대폰의 밝기 설정을 따라가요", icon: "brightness-6" },
  { mode: "light", label: "라이트", description: "밝고 산뜻한 Morrow", icon: "light-mode" },
  { mode: "dark", label: "다크", description: "눈이 편한 어두운 화면", icon: "dark-mode" },
];

export default function SettingsScreen() {
  const colors = useLingoPalette();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
  const { themeMode, colorScheme, setThemeMode, accent, setAccent } = useThemeContext();
  const today = useToday();
  const [nameInput, setNameInput] = useState(profile.name || "");
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [lastCrash, setLastCrash] = useState<CrashEntry | null>(null);
  const cloudConfigured = isSupabaseConfigured();

  const displayName = profile.name.trim() || "학습자";
  const initial = displayName.slice(0, 1).toUpperCase();
  const streak = getStreak(state, today);
  const totalMinutes = getTotalStudyMinutes(state);
  const accentLabel = ACCENTS.find((option) => option.id === accent)?.label ?? ACCENTS[0].label;

  useEffect(() => {
    let active = true;
    void readLastCrash().then((entry) => {
      if (active) setLastCrash(entry);
    });
    return () => {
      active = false;
    };
  }, []);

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

  const handleClearCrash = async () => {
    await clearLastCrash();
    setLastCrash(null);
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
      <Text style={styles.levelLang}>
        {flag} {label} 현재 레벨
      </Text>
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
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={21} color={colors.ink} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>MORROW</Text>
            <Text style={styles.title}>내 설정</Text>
          </View>
          <View style={styles.headerIcon}>
            <MaterialIcons name="tune" size={20} color={colors.purple} />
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
          <MaterialIcons name="verified" size={22} color={colors.mintDark} />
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
                  <MaterialIcons name={option.icon} size={19} color={selected ? colors.onPrimary : colors.purple} />
                </View>
                <View style={styles.themeCopy}>
                  <Text style={[styles.themeLabel, selected && styles.themeLabelSelected]}>{option.label}</Text>
                  <Text style={styles.themeDescription}>{option.description}</Text>
                </View>
                <MaterialIcons
                  name={selected ? "radio-button-checked" : "radio-button-unchecked"}
                  size={21}
                  color={selected ? colors.purple : colors.muted}
                />
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.themeHint}>
          지금 화면: {colorScheme === "dark" ? "다크" : "라이트"} · 밝기와 색은 이 기기에 저장돼요.
        </Text>

        <Text style={styles.sectionTitle}>색상 테마</Text>
        <View style={styles.accentGrid}>
          {ACCENTS.map((option) => {
            const selected = option.id === accent;
            return (
              <Pressable
                key={option.id}
                onPress={() => setAccent(option.id as AccentId)}
                style={[styles.accentCard, selected && styles.accentCardSelected]}
              >
                <View style={[styles.accentSwatch, { backgroundColor: option.swatchSoft }]}>
                  <View style={[styles.accentDot, { backgroundColor: option.swatch }]} />
                  <View style={[styles.accentBar, { backgroundColor: option.swatch, opacity: 0.35 }]} />
                </View>
                <View style={styles.accentCopy}>
                  <Text style={[styles.accentLabel, selected && styles.accentLabelSelected]}>
                    {option.label}
                  </Text>
                  <Text style={styles.accentDescription}>{option.description}</Text>
                </View>
                <MaterialIcons
                  name={selected ? "check-circle" : "radio-button-unchecked"}
                  size={19}
                  color={selected ? colors.purple : colors.muted}
                />
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.themeHint}>
          시원한 민트·블루 톤으로 바꿀 수 있어요. 지금은 <Text style={styles.themeHintStrong}>{accentLabel}</Text>
          {accent === DEFAULT_ACCENT ? " (기본)" : ""}예요.
        </Text>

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
                    color={syncStatus === "error" ? colors.coralDark : colors.purple}
                  />
                </View>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountEmailText}>{authUser?.email ?? "이메일 계정으로 로그인됨"}</Text>
                  <Text style={styles.syncHint}>{syncLabel}</Text>
                </View>
              </View>
              {syncStatus === "error" ? (
                <Pressable onPress={() => void syncNow()} style={styles.syncRetryButton}>
                  <MaterialIcons name="refresh" size={16} color={colors.purple} />
                  <Text style={styles.syncRetryText}>다시 동기화</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => void handleSignOut()}
                disabled={signingOut}
                style={[styles.signOutButton, confirmSignOut && styles.signOutButtonArmed]}
              >
                <MaterialIcons name="logout" size={17} color={confirmSignOut ? colors.onPrimary : colors.coralDark} />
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
              <Text style={styles.syncHint}>
                이메일로 로그인하면 진도·연속 학습일이 서버에 저장되고, 다른 기기에서도 이어서 학습할 수 있어요.
              </Text>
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
              placeholderTextColor={colors.muted}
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

        <Text style={styles.sectionTitle}>앱 진단</Text>
        <View style={styles.profileCard}>
          {lastCrash ? (
            <>
              <Text style={styles.crashTitle}>지난번에 앱에서 오류가 있었어요</Text>
              <Text style={styles.crashMeta}>
                {lastCrash.kind} · {lastCrash.at ? lastCrash.at.replace("T", " ").slice(0, 16) : "시각 없음"}
              </Text>
              <Text style={styles.crashMessage} selectable>
                {lastCrash.message}
              </Text>
              <Pressable onPress={() => void handleClearCrash()} style={styles.crashClearButton}>
                <MaterialIcons name="delete-outline" size={16} color={colors.muted} />
                <Text style={styles.crashClearText}>기록 지우기</Text>
              </Pressable>
            </>
          ) : (
            <Text style={styles.syncHint}>
              최근에 기록된 오류가 없어요. 앱이 갑자기 꺼지면 그 이유가 여기에 남습니다.
            </Text>
          )}
          <Text style={styles.themeHint}>앱 버전 1.0.0 · 테마 {accentLabel}</Text>
        </View>

        <Pressable onPress={handleReset} style={styles.resetButton}>
          <MaterialIcons name="restart-alt" size={18} color={colors.coralDark} />
          <Text style={styles.resetText}>
            {confirmReset ? "한 번 더 누르면 학습 기록이 초기화돼요" : "학습 진도·연속 기록 초기화"}
          </Text>
        </Pressable>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (colors: LingoPalette) =>
  StyleSheet.create({
    content: { width: "100%", maxWidth: 600, alignSelf: "center", paddingHorizontal: 20, paddingTop: 16, paddingBottom: 42 },
    header: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
    backButton: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.paper, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line },
    headerCopy: { flex: 1, marginLeft: 12 },
    eyebrow: { color: colors.purple, fontSize: 11, letterSpacing: 1.2, fontWeight: "900" },
    title: { color: colors.ink, fontSize: 27, lineHeight: 32, fontWeight: "900", marginTop: 4 },
    headerIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: colors.lavender, alignItems: "center", justifyContent: "center" },
    accountCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.paper, borderRadius: 21, borderWidth: 1, borderColor: colors.line, padding: 16 },
    accountAvatar: { width: 50, height: 50, borderRadius: 18, backgroundColor: colors.yellow, borderWidth: 2, borderColor: colors.yellowDark, alignItems: "center", justifyContent: "center" },
    accountInitial: { color: colors.yellowDark, fontSize: 19, fontWeight: "900" },
    accountCopy: { flex: 1 },
    accountName: { color: colors.ink, fontSize: 15, fontWeight: "900" },
    accountEmail: { color: colors.muted, fontSize: 12, fontWeight: "600", marginTop: 4 },
    accountRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    syncIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.lavender, alignItems: "center", justifyContent: "center" },
    accountEmailText: { color: colors.ink, fontSize: 14, fontWeight: "900" },
    syncHint: { color: colors.muted, fontSize: 11, lineHeight: 16, fontWeight: "600", marginTop: 4 },
    accountLoginButton: { marginTop: 14 },
    syncRetryButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.purple, backgroundColor: colors.lavender },
    syncRetryText: { color: colors.purple, fontSize: 12, fontWeight: "800" },
    signOutButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginTop: 14, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.coral, backgroundColor: colors.background },
    signOutButtonArmed: { backgroundColor: colors.coralDark, borderColor: colors.coralDark },
    signOutText: { color: colors.coralDark, fontSize: 13, fontWeight: "800" },
    signOutTextArmed: { color: colors.onPrimary },
    sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: "900", marginTop: 26, marginBottom: 10 },
    profileCard: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 21, padding: 16 },
    fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: "800", marginBottom: 8 },
    nameRow: { flexDirection: "row", gap: 8, alignItems: "center" },
    nameInput: { flex: 1, height: 46, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, paddingHorizontal: 14, color: colors.ink, fontSize: 14, fontWeight: "700" },
    saveButton: { minWidth: 78, height: 46 },
    levelBlock: { gap: 8 },
    levelLang: { color: colors.ink, fontSize: 13, fontWeight: "900" },
    levelChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    levelChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background },
    levelChipSelected: { backgroundColor: colors.purple, borderColor: colors.purple },
    levelChipText: { color: colors.muted, fontSize: 12, fontWeight: "800" },
    levelChipTextSelected: { color: colors.onPrimary },
    divider: { height: 1, backgroundColor: colors.line, marginVertical: 14 },
    levelHint: { color: colors.muted, fontSize: 11, fontWeight: "600", marginTop: 12 },
    themeCard: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 21, paddingHorizontal: 13 },
    themeOption: { minHeight: 70, flexDirection: "row", alignItems: "center", gap: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
    themeOptionSelected: { backgroundColor: colors.subtle, marginHorizontal: -13, paddingHorizontal: 13, borderRadius: 17, borderBottomColor: "transparent" },
    themeIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.lavender, alignItems: "center", justifyContent: "center" },
    themeIconSelected: { backgroundColor: colors.purple },
    themeCopy: { flex: 1 },
    themeLabel: { color: colors.ink, fontSize: 13, fontWeight: "900" },
    themeLabelSelected: { color: colors.purpleDark },
    themeDescription: { color: colors.muted, fontSize: 11, fontWeight: "600", marginTop: 3 },
    themeHint: { color: colors.muted, fontSize: 11, fontWeight: "600", marginTop: 10, lineHeight: 17 },
    themeHintStrong: { color: colors.purpleDark, fontWeight: "900" },
    accentGrid: { gap: 9 },
    accentCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 19, padding: 12 },
    accentCardSelected: { borderColor: colors.purple, backgroundColor: colors.subtle },
    accentSwatch: { width: 52, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center", gap: 4 },
    accentDot: { width: 16, height: 16, borderRadius: 8 },
    accentBar: { width: 26, height: 5, borderRadius: 99 },
    accentCopy: { flex: 1 },
    accentLabel: { color: colors.ink, fontSize: 13, fontWeight: "900" },
    accentLabelSelected: { color: colors.purpleDark },
    accentDescription: { color: colors.muted, fontSize: 11, fontWeight: "600", marginTop: 3 },
    crashTitle: { color: colors.ink, fontSize: 13, fontWeight: "900" },
    crashMeta: { color: colors.muted, fontSize: 10, fontWeight: "700", marginTop: 4 },
    crashMessage: { color: colors.coralDark, fontSize: 11, lineHeight: 17, fontWeight: "700", marginTop: 8 },
    crashClearButton: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
    crashClearText: { color: colors.muted, fontSize: 11, fontWeight: "800" },
    resetButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 22, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.coral, backgroundColor: colors.paper },
    resetText: { color: colors.coralDark, fontSize: 13, fontWeight: "800" },
  });
