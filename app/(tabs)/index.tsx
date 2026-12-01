import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { IconBadge, LanguageToggle, ProgressBar, SectionTitle, Sparkle, useLingoPalette } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import { SpeakButton } from "@/components/speak-button";
import { getDailyLearning } from "@/constants/daily-learning";
import { getCards, getLesson, levelMeta, type Language } from "@/constants/learning-data";
import { getDemoCrewMinutes, teamData } from "@/constants/team-data";
import { useResponsive } from "@/hooks/use-responsive";
import { useToday } from "@/hooks/use-today";
import { useLearning } from "@/lib/learning-store";
import {
  getStreak,
  getTodayCards,
  getTodayMinutes,
  getWeekDays,
  getWeeklyMinutes,
} from "@/lib/learning-stats";

export default function HomeScreen() {
  const { state, profile, levels } = useLearning();
  const [pickedLanguage, setPickedLanguage] = useState<Language | null>(null);
  const colors = useLingoPalette();
  const { contentMaxWidth, horizontalPadding } = useResponsive();
  const today = useToday();
  const dailyLearning = useMemo(() => getDailyLearning(today), [today]);

  const language = pickedLanguage ?? profile.preferredLanguage;
  const level = levels[language];
  const lesson = getLesson(language, level);
  const deck = getCards(language, level);
  const goal = deck.length || lesson.items || 1;
  const todayCards = getTodayCards(state, today);
  const todayMinutes = Math.round(getTodayMinutes(state, today));
  const todayProgress = Math.min(1, todayCards / goal);
  const streak = getStreak(state, today);
  const week = getWeekDays(state, today);
  const weeklyMinutes = getWeeklyMinutes(state, today);
  const crewMinutes = getDemoCrewMinutes() + weeklyMinutes;
  const speakerText = deck[0]?.phrase ?? lesson.title;

  const displayName = profile.name.trim() || "학습자";
  const initials = profile.name.trim() ? profile.name.trim().slice(0, 2).toUpperCase() : "MO";
  const pageStyles = useMemo(() => createPageStyles(colors), [colors]);

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={[pageStyles.content, { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }]} showsVerticalScrollIndicator={false}>
        <View style={pageStyles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={pageStyles.greeting}>안녕, {displayName}님 <Text style={{ fontSize: 18 }}>✋</Text></Text>
            <Text style={pageStyles.subGreeting}>{dailyLearning.displayDate} {dailyLearning.weekday} · {dailyLearning.message}</Text>
          </View>
          <Pressable onPress={() => router.push("/settings")} style={pageStyles.avatar}><Text style={pageStyles.avatarText}>{initials}</Text><View style={pageStyles.onlineDot} /></Pressable>
        </View>

        {profile.name.trim() ? null : (
          <Pressable style={pageStyles.nameHint} onPress={() => router.push("/login")}>
            <MaterialIcons name="face" size={17} color={colors.purple} />
            <Text style={pageStyles.nameHintText}>이름을 정하면 내 기록이 더 분명해져요</Text>
            <MaterialIcons name="chevron-right" size={18} color={colors.purple} />
          </Pressable>
        )}

        <View style={pageStyles.streakCard}>
          <View style={pageStyles.streakTop}><View style={pageStyles.streakIcon}><Text style={{ fontSize: 23 }}>🔥</Text></View><View><Text style={pageStyles.streakLabel}>연속 학습</Text><Text style={pageStyles.streakValue}>{streak > 0 ? `${streak}일째` : "0일째"} <Text style={pageStyles.streakSuffix}>{streak > 0 ? "이어가는 중!" : "오늘부터 시작!"}</Text></Text></View></View>
          <View style={pageStyles.streakSparkles}><Sparkle color={colors.yellow} size={20} /><Sparkle color={colors.onPrimary} size={12} /></View>
          <View style={pageStyles.weekRow}>{week.map((day) => <View key={day.key} style={pageStyles.dayItem}><Text style={[pageStyles.dayLabel, day.isToday && pageStyles.dayLabelToday]}>{day.label}</Text><View style={[pageStyles.dayDot, day.done && pageStyles.dayDotDone, day.isToday && !day.done && pageStyles.dayDotToday]}>{day.done ? <MaterialIcons name="check" size={13} color={colors.purpleDark} /> : null}</View></View>)}</View>
        </View>

        <View style={pageStyles.sectionBlock}>
          <SectionTitle eyebrow="TODAY" title="오늘의 학습" action="전체 보기" onPress={() => router.push("/learn")} />
          <View style={pageStyles.goalCard}>
            <View style={pageStyles.goalHeader}><View style={{ flex: 1 }}><Text style={pageStyles.goalTitle}>오늘의 {lesson.category}</Text><Text style={pageStyles.goalMeta}>{Math.min(todayCards, goal)}/{goal}개 완료 · 오늘 {todayMinutes}분 학습</Text></View><View style={pageStyles.goalCircle}><Text style={pageStyles.goalPercent}>{Math.round(todayProgress * 100)}%</Text></View></View>
            <ProgressBar progress={todayProgress} color={colors.purple} track={colors.highlight} height={10} />
            <Pressable style={pageStyles.continueRow} onPress={() => router.push("/learn")}><Text style={pageStyles.continueText}>{todayCards >= goal ? "한 번 더 복습하기" : todayCards > 0 ? "이어서 공부하기" : "오늘 학습 시작하기"}</Text><MaterialIcons name="arrow-forward" size={18} color={colors.purple} /></Pressable>
          </View>
        </View>

        <View style={pageStyles.sectionBlock}>
          <SectionTitle eyebrow="MY LANGUAGES" title="오늘은 어떤 언어부터?" />
          <LanguageToggle language={language} onChange={setPickedLanguage} />
        </View>

        <View style={pageStyles.featureCard}>
          <View style={pageStyles.featureTop}><View style={{ flex: 1 }}><View style={pageStyles.featureTag}><Text style={pageStyles.featureTagText}>{language === "chinese" ? "중국어" : "영어"} · {levelMeta[lesson.level].label}</Text></View><Text style={pageStyles.featureTitle}>{lesson.title}</Text><Text style={pageStyles.featureSubtitle}>{lesson.subtitle}</Text></View><IconBadge icon={language === "chinese" ? "translate" : "chat-bubble-outline"} color={lesson.accent === "yellow" ? colors.yellowDark : colors.purple} background={lesson.accent === "yellow" ? colors.yellow : colors.lavender} size={52} /></View>
          <View style={pageStyles.featureBottom}><Text style={pageStyles.featureDuration}><MaterialIcons name="schedule" size={15} color={colors.muted} /> {lesson.duration} · {lesson.items}개 표현</Text><View style={pageStyles.featureActions}><SpeakButton text={speakerText} language={language} tone="ghost" iconSize={17} /><Pressable onPress={() => router.push("/learn")} style={pageStyles.roundArrow}><MaterialIcons name="arrow-forward" size={18} color={colors.onPrimary} /></Pressable></View></View>
        </View>

        <Pressable style={pageStyles.crewCard} onPress={() => router.push("/team")}><View style={pageStyles.crewIcon}><MaterialIcons name="groups" size={22} color={colors.purple} /></View><View style={{ flex: 1 }}><Text style={pageStyles.crewEyebrow}>STUDY CREW</Text><Text style={pageStyles.crewTitle}>친구들과 같이 공부하기</Text><Text style={pageStyles.crewSubtitle}>이번 주 우리 크루 {crewMinutes}분 · 목표 {teamData.weeklyGoal}분</Text></View><MaterialIcons name="arrow-forward-ios" size={16} color={colors.purple} /></Pressable>

        <View style={pageStyles.quickRow}><Pressable style={pageStyles.quickCard} onPress={() => router.push("/test")}><IconBadge icon="poll" color={colors.coralDark} background={colors.coral} size={42} /><Text style={pageStyles.quickTitle}>내 레벨{`\n`}확인하기</Text><MaterialIcons style={pageStyles.quickArrow} name="north-east" size={17} color={colors.coralDark} /></Pressable><Pressable style={pageStyles.quickCard} onPress={() => router.push("/progress")}><IconBadge icon="insights" color={colors.mintDark} background={colors.mint} size={42} /><Text style={pageStyles.quickTitle}>학습 기록{`\n`}살펴보기</Text><MaterialIcons style={pageStyles.quickArrow} name="north-east" size={17} color={colors.mintDark} /></Pressable></View>
        <View style={pageStyles.bottomNote}><Text style={pageStyles.noteEmoji}>💡</Text><Text style={pageStyles.noteText}>{dailyLearning.tip}</Text></View>
      </ScrollView>
    </ScreenContainer>
  );
}

const createPageStyles = (colors: ReturnType<typeof useLingoPalette>) => StyleSheet.create({
  content: { width: "100%", alignSelf: "center", paddingTop: 16, paddingBottom: 36 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  greeting: { color: colors.ink, fontSize: 24, lineHeight: 31, fontWeight: "800" },
  subGreeting: { color: colors.muted, fontSize: 13, marginTop: 4, fontWeight: "600" },
  avatar: { width: 44, height: 44, borderRadius: 16, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.line },
  avatarText: { color: colors.yellowDark, fontSize: 13, fontWeight: "900" },
  onlineDot: { position: "absolute", width: 10, height: 10, borderRadius: 5, right: -1, bottom: -1, backgroundColor: "#48BF8A", borderWidth: 2, borderColor: colors.background },
  nameHint: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: colors.lavender, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 16 },
  nameHintText: { flex: 1, color: colors.purpleDark, fontSize: 12, fontWeight: "800" },
  streakCard: { backgroundColor: colors.purple, borderRadius: 24, padding: 18, overflow: "hidden", shadowColor: colors.purple, shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  streakTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  streakIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: "#FFFFFF26", alignItems: "center", justifyContent: "center" },
  streakLabel: { color: colors.onPrimarySoft, fontSize: 12, fontWeight: "800", marginBottom: 2 },
  streakValue: { color: colors.onPrimary, fontSize: 19, fontWeight: "900" },
  streakSuffix: { color: colors.onPrimaryFaint, fontSize: 14, fontWeight: "700" },
  streakSparkles: { position: "absolute", right: 18, top: 18, alignItems: "flex-end", gap: 7 },
  weekRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  dayItem: { alignItems: "center", gap: 7 },
  dayLabel: { color: colors.onPrimarySoft, fontSize: 11, fontWeight: "700" },
  dayLabelToday: { color: colors.onPrimary, fontSize: 11, fontWeight: "900" },
  dayDot: { width: 25, height: 25, borderRadius: 10, borderWidth: 1, borderColor: "#FFFFFF40", alignItems: "center", justifyContent: "center" },
  dayDotDone: { backgroundColor: colors.onPrimary, borderColor: colors.onPrimary },
  dayDotToday: { borderWidth: 2, borderColor: colors.onPrimary },
  sectionBlock: { marginTop: 26 },
  goalCard: { backgroundColor: colors.paper, borderRadius: 22, padding: 17, borderWidth: 1, borderColor: colors.line },
  goalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16, gap: 10 },
  goalTitle: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  goalMeta: { color: colors.muted, fontSize: 12, marginTop: 5, fontWeight: "600" },
  goalCircle: { width: 48, height: 48, borderRadius: 24, borderWidth: 5, borderColor: colors.lavender, alignItems: "center", justifyContent: "center" },
  goalPercent: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  continueRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 15, marginTop: 15, borderTopWidth: 1, borderTopColor: colors.line },
  continueText: { color: colors.purple, fontSize: 13, fontWeight: "900" },
  featureCard: { backgroundColor: colors.mint, borderRadius: 24, padding: 18, marginTop: 16 },
  featureTop: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  featureTag: { alignSelf: "flex-start", backgroundColor: "#FFFFFFA8", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, marginBottom: 10 },
  featureTagText: { color: colors.mintDark, fontSize: 11, fontWeight: "900" },
  featureTitle: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: "900", maxWidth: 235 },
  featureSubtitle: { color: colors.mintDark, fontSize: 12, marginTop: 6, fontWeight: "600" },
  featureBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 23 },
  featureActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  featureDuration: { color: colors.mintDark, fontSize: 12, fontWeight: "700" },
  roundArrow: { width: 36, height: 36, borderRadius: 13, backgroundColor: colors.mintDark, alignItems: "center", justifyContent: "center" },
  quickRow: { flexDirection: "row", gap: 12, marginTop: 12 },
  quickCard: { flex: 1, minHeight: 108, backgroundColor: colors.paper, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: colors.line, position: "relative" },
  quickTitle: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: "900", marginTop: 10 },
  quickArrow: { position: "absolute", right: 14, top: 16 },
  crewCard: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: colors.lavender, borderRadius: 20, padding: 14, marginTop: 12 },
  crewIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.onPrimary, alignItems: "center", justifyContent: "center" },
  crewEyebrow: { color: colors.purple, fontSize: 9, letterSpacing: 1, fontWeight: "900" },
  crewTitle: { color: colors.ink, fontSize: 14, fontWeight: "900", marginTop: 3 },
  crewSubtitle: { color: colors.muted, fontSize: 11, marginTop: 4, fontWeight: "600" },
  bottomNote: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 6, marginTop: 18 },
  noteEmoji: { fontSize: 16 },
  noteText: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 18, fontWeight: "600" },
});
