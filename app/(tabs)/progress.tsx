import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ScrollView, Pressable, StyleSheet, Text, View } from "react-native";
import { useMemo } from "react";

import { IconBadge, ProgressBar, SectionTitle, useLingoPalette, type LingoPalette } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import { LANGUAGES, LEVELS, languageMeta, levelMeta } from "@/constants/learning-data";
import { useResponsive } from "@/hooks/use-responsive";
import { useToday } from "@/hooks/use-today";
import {
  getBadges,
  getLevelProgress,
  getLanguageProgress,
  getOverallProgress,
  getStreak,
  getTotalCardsStudied,
  getUniqueCardCount,
  getWeeklyMinutes,
  type BadgeId,
} from "@/lib/learning-stats";
import { useLearning } from "@/lib/learning-store";

const buildMilestoneColors = (colors: LingoPalette): Record<string, { color: string; background: string }> => ({
  starter: { color: colors.purple, background: colors.lavender },
  beginner: { color: colors.mintDark, background: colors.mint },
  intermediate: { color: colors.yellowDark, background: colors.yellow },
  upper: { color: colors.coralDark, background: colors.coral },
});

const badgeIcons: Record<BadgeId, keyof typeof MaterialIcons.glyphMap> = {
  "first-card": "flag",
  "streak-3": "local-fire-department",
  "streak-7": "whatshot",
  "cards-10": "menu-book",
  "cards-30": "auto-stories",
  "level-test": "fact-check",
};

export default function ProgressScreen() {
  const colors = useLingoPalette();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { state, levels } = useLearning();
  const { contentMaxWidth, horizontalPadding } = useResponsive();
  const today = useToday();
  const milestoneColors = useMemo(() => buildMilestoneColors(colors), [colors]);

  const weeklyMinutes = getWeeklyMinutes(state, today);
  const uniqueCards = getUniqueCardCount(state);
  const studiedCards = getTotalCardsStudied(state);
  const streak = getStreak(state, today);
  const overall = getOverallProgress(state);
  const badges = getBadges(state, today);
  const earnedBadges = badges.filter((badge) => badge.earned).length;
  const summaryTitle = streak >= 3 ? "꾸준히 잘하고 있어요!" : studiedCards > 0 ? "좋은 시작이에요!" : "오늘부터 채워볼까요?";

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={[styles.content, { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>MY JOURNEY</Text><Text style={styles.title}>나의 학습 기록</Text></View><View style={styles.headerIcon}><MaterialIcons name="emoji-events" size={21} color={colors.yellowDark} /></View></View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryTitleRow}><View><Text style={styles.summaryEyebrow}>THIS WEEK</Text><Text style={styles.summaryTitle}>{summaryTitle}</Text></View><Text style={styles.summaryEmoji}>🌈</Text></View>
          <View style={styles.summaryStats}>
            <View><Text style={styles.bigNumber}>{weeklyMinutes}</Text><Text style={styles.statLabel}>분 학습</Text></View>
            <View style={styles.statDivider} />
            <View><Text style={styles.bigNumber}>{uniqueCards}</Text><Text style={styles.statLabel}>누적 표현</Text></View>
            <View style={styles.statDivider} />
            <View><Text style={styles.bigNumber}>{streak}<Text style={styles.bigUnit}>일</Text></Text><Text style={styles.statLabel}>연속 학습</Text></View>
          </View>
        </View>

        {studiedCards === 0 ? (
          <Pressable style={styles.emptyCard} onPress={() => router.push("/learn")}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.emptyTitle}>아직 기록이 비어 있어요</Text>
              <Text style={styles.emptyText}>학습 탭에서 첫 카드를 완료하면 이 화면이 바로 채워져요.</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={colors.purple} />
          </Pressable>
        ) : null}

        <SectionTitle eyebrow="BY LANGUAGE" title="언어별 진도" />
        <View style={styles.languageProgressCard}>
          {LANGUAGES.map((language) => {
            const progress = getLanguageProgress(state, language);
            const meta = languageMeta[language];
            const accent = language === "chinese" ? colors.coralDark : colors.purple;
            const track = language === "chinese" ? colors.coral : colors.lavender;
            return (
              <View key={language} style={styles.languageBlock}>
                <View style={styles.languageLine}>
                  <View style={styles.languageName}>
                    <Text style={styles.flag}>{meta.flag}</Text>
                    <View>
                      <Text style={styles.languageTitle}>{meta.label}</Text>
                      <Text style={styles.languageMeta}>{progress.completed}/{progress.total} 표현 · 현재 레벨 {levelMeta[levels[language]].label}</Text>
                    </View>
                  </View>
                  <Text style={styles.languagePercent}>{Math.round(progress.percent * 100)}%</Text>
                </View>
                <ProgressBar progress={progress.percent} color={accent} track={track} height={9} />
              </View>
            );
          })}
        </View>

        <SectionTitle eyebrow="LEVEL ROADMAP" title="나의 레벨 로드맵" action="학습하기" onPress={() => router.push("/learn")} />
        <View style={styles.roadmap}>
          {LEVELS.map((level, index) => {
            const progress = getLevelProgress(state, level);
            const colors = milestoneColors[level] ?? milestoneColors.starter;
            const myLevelFlags = LANGUAGES.filter((language) => levels[language] === level).map((language) => languageMeta[language].flag).join(" ");
            const caption = progress.completed > 0 ? `${progress.completed}/${progress.total}개 표현 완료` : "아직 시작 전이에요";
            return (
              <View key={level} style={styles.milestone}>
                <View style={styles.milestoneRail}>
                  {index > 0 ? <View style={[styles.rail, { backgroundColor: colors.color }]} /> : null}
                  <View style={[styles.milestoneDot, { backgroundColor: colors.background, borderColor: colors.color }]}><Text style={styles.milestoneEmoji}>{levelMeta[level].emoji}</Text></View>
                </View>
                <View style={styles.milestoneBody}>
                  <View style={styles.milestoneHeader}>
                    <Text style={styles.milestoneTitle}>{levelMeta[level].label}{myLevelFlags ? `  ${myLevelFlags} 내 레벨` : ""}</Text>
                    <Text style={[styles.milestonePercent, { color: colors.color }]}>{Math.round(progress.percent * 100)}%</Text>
                  </View>
                  <Text style={styles.milestoneCaption}>{caption}</Text>
                  <ProgressBar progress={progress.percent} color={colors.color} track={colors.highlight} height={6} />
                </View>
              </View>
            );
          })}
        </View>

        <SectionTitle eyebrow="BADGES" title={`달성한 뱃지 ${earnedBadges}/${badges.length}`} />
        <View style={styles.badgeList}>
          {badges.map((badge) => (
            <View key={badge.id} style={[styles.badgeRow, !badge.earned && styles.badgeRowLocked]}>
              <IconBadge icon={badgeIcons[badge.id]} color={badge.earned ? colors.yellowDark : colors.muted} background={badge.earned ? colors.yellow : colors.subtle} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.badgeTitle, !badge.earned && styles.badgeTitleLocked]}>{badge.title}</Text>
                <Text style={styles.badgeText}>{badge.description}</Text>
              </View>
              {badge.earned ? <MaterialIcons name="verified" size={19} color={colors.mintDark} /> : <MaterialIcons name="lock-outline" size={17} color={colors.muted} />}
            </View>
          ))}
        </View>

        <View style={styles.overallNote}>
          <IconBadge icon="insights" color={colors.purple} background={colors.lavender} size={42} />
          <View style={{ flex: 1 }}>
            <Text style={styles.overallTitle}>전체 {Math.round(overall.percent * 100)}% 익혔어요</Text>
            <Text style={styles.overallText}>{overall.completed}/{overall.total}개 표현을 한 번 이상 완료했어요. 같은 표현을 다시 봐도 기록에 쌓여요.</Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (colors: LingoPalette) =>
  StyleSheet.create({
  content: { width: "100%", alignSelf: "center", paddingTop: 16, paddingBottom: 44 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  eyebrow: { color: colors.purple, fontSize: 11, fontWeight: "900", letterSpacing: 1.3, marginBottom: 5 },
  title: { color: colors.ink, fontSize: 27, lineHeight: 32, fontWeight: "900" },
  headerIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  summaryCard: { backgroundColor: colors.contrast, borderRadius: 24, padding: 19, marginBottom: 24 },
  summaryTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryEyebrow: { color: colors.contrastMuted, fontSize: 10, letterSpacing: 1.2, fontWeight: "900" },
  summaryTitle: { color: colors.contrastText, fontSize: 17, fontWeight: "900", marginTop: 5 },
  summaryEmoji: { fontSize: 31 },
  summaryStats: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 23 },
  bigNumber: { color: colors.contrastText, fontSize: 24, fontWeight: "900" },
  bigUnit: { fontSize: 13, marginLeft: 2 },
  statLabel: { color: colors.contrastMuted, fontSize: 11, marginTop: 3, fontWeight: "700" },
  statDivider: { width: 1, height: 36, backgroundColor: colors.contrastMuted, opacity: 0.35 },
  emptyCard: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: colors.mint, borderRadius: 19, padding: 14, marginBottom: 24 },
  emptyEmoji: { fontSize: 24 },
  emptyTitle: { color: colors.mintDark, fontSize: 13, fontWeight: "900" },
  emptyText: { color: colors.mintDark, fontSize: 11, lineHeight: 17, marginTop: 4, fontWeight: "600" },
  languageProgressCard: { backgroundColor: colors.paper, borderRadius: 21, borderWidth: 1, borderColor: colors.line, padding: 17, marginBottom: 28, gap: 18 },
  languageBlock: { gap: 9 },
  languageLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  languageName: { flexDirection: "row", alignItems: "center", gap: 10 },
  flag: { fontSize: 23 },
  languageTitle: { color: colors.ink, fontSize: 14, fontWeight: "900" },
  languageMeta: { color: colors.muted, fontSize: 11, marginTop: 3, fontWeight: "600" },
  languagePercent: { color: colors.ink, fontSize: 14, fontWeight: "900" },
  roadmap: { gap: 0 },
  milestone: { flexDirection: "row", minHeight: 74 },
  milestoneRail: { width: 43, alignItems: "center", position: "relative" },
  rail: { position: "absolute", width: 2, height: 30, top: -13, opacity: 0.4 },
  milestoneDot: { width: 35, height: 35, borderRadius: 13, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  milestoneEmoji: { fontSize: 17 },
  milestoneBody: { flex: 1, marginLeft: 10, paddingBottom: 17 },
  milestoneHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  milestoneTitle: { color: colors.ink, fontSize: 14, fontWeight: "900" },
  milestonePercent: { fontSize: 12, fontWeight: "900" },
  milestoneCaption: { color: colors.muted, fontSize: 11, marginTop: 4, marginBottom: 8, fontWeight: "600" },
  badgeList: { gap: 9 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: colors.paper, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 12 },
  badgeRowLocked: { backgroundColor: colors.subtle },
  badgeTitle: { color: colors.ink, fontSize: 13, fontWeight: "900" },
  badgeTitleLocked: { color: colors.muted },
  badgeText: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 3, fontWeight: "600" },
  overallNote: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: colors.lavender, borderRadius: 19, padding: 14, marginTop: 18 },
  overallTitle: { color: colors.purpleDark, fontSize: 13, fontWeight: "900" },
  overallText: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 4, fontWeight: "600" },
});
