import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";

import { IconBadge, PrimaryButton, ProgressBar, SectionTitle, useLingoPalette, type LingoPalette } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import { buildCrewMembers, teamData } from "@/constants/team-data";
import { useResponsive } from "@/hooks/use-responsive";
import { useToday } from "@/hooks/use-today";
import { getStreak, getTodayCards, getWeeklyMinutes } from "@/lib/learning-stats";
import { useLearning } from "@/lib/learning-store";

export default function TeamScreen() {
  const colors = useLingoPalette();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { state, profile } = useLearning();
  const { isTablet, contentMaxWidth, horizontalPadding } = useResponsive();
  const [copied, setCopied] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joined, setJoined] = useState(false);

  const today = useToday();
  const weeklyMinutes = getWeeklyMinutes(state, today);
  const todayCards = getTodayCards(state, today);
  const streak = getStreak(state, today);
  const members = useMemo(
    () =>
      buildCrewMembers({
        name: profile.name,
        minutes: weeklyMinutes,
        completedToday: todayCards > 0,
      }),
    [profile.name, weeklyMinutes, todayCards],
  );
  const me = members.find((member) => member.isMe);
  const crewMinutes = members.reduce((sum, member) => sum + member.learnedMinutes, 0);
  const progress = Math.min(1, crewMinutes / teamData.weeklyGoal);
  const remainingMinutes = Math.max(0, teamData.weeklyGoal - crewMinutes);
  const completedMembers = members.filter((member) => member.completedToday).length;

  const copyCode = async () => {
    if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(teamData.code);
    }
    setCopied(true);
  };

  const shareCrew = async () => {
    try {
      await Share.share({ message: `Morrow 스터디 크루 “${teamData.name}”에 함께해요! 초대 코드: ${teamData.code}` });
    } catch {
      setCopied(true);
    }
  };

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={[styles.content, { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>LEARN WITH FRIENDS</Text><Text style={styles.title}>스터디 크루</Text></View><View style={styles.headerIcon}><MaterialIcons name="groups" size={22} color={colors.purple} /></View></View>

        <View style={styles.guildHero}>
          <View style={styles.heroTop}><View style={styles.guildMark}><MaterialIcons name="diversity-3" size={25} color={colors.onPrimary} /></View><View style={{ flex: 1 }}><Text style={styles.guildLabel}>MY STUDY CREW</Text><Text style={styles.guildName}>{teamData.name}</Text></View><View style={styles.memberCount}><Text style={styles.memberCountNumber}>{members.length}</Text><Text style={styles.memberCountLabel}>멤버</Text></View></View>
          <Text style={styles.heroMessage}>혼자보다 같이 하면, 오늘의 한 문장이 더 오래 남아요.</Text>
          <View style={styles.myRankChip}><Text style={styles.myRankText}>이번 주 내 순위 {me ? `${me.rank}위 · ${me.learnedMinutes}분` : "-"}</Text></View>
          <View style={styles.avatarRow}>{members.map((member) => <View key={member.id} style={[styles.memberAvatar, { backgroundColor: member.color }]}><Text style={styles.memberInitial}>{member.initials}</Text>{member.completedToday ? <View style={styles.avatarCheck}><MaterialIcons name="check" size={9} color={colors.onPrimary} /></View> : null}</View>)}<Pressable style={styles.addMemberButton} onPress={shareCrew}><MaterialIcons name="person-add-alt-1" size={18} color={colors.purple} /></Pressable></View>
          <View style={styles.codeBox}><View><Text style={styles.codeLabel}>친구 초대 코드</Text><Text style={styles.codeValue}>{teamData.code}</Text></View><View style={styles.codeActions}><Pressable onPress={copyCode} style={styles.codeAction}><MaterialIcons name={copied ? "check" : "content-copy"} size={16} color={colors.onPrimary} /><Text style={styles.codeActionText}>{copied ? "복사됨" : "복사"}</Text></Pressable><Pressable onPress={shareCrew} style={styles.codeAction}><MaterialIcons name="ios-share" size={16} color={colors.onPrimary} /><Text style={styles.codeActionText}>공유</Text></Pressable></View></View>
        </View>

        <View style={[styles.summaryRow, isTablet && styles.summaryRowTablet]}>
          <View style={[styles.goalCard, isTablet && styles.halfCard]}>
            <View style={styles.cardTitleRow}><View><Text style={styles.cardEyebrow}>THIS WEEK</Text><Text style={styles.cardTitle}>같이 채우는 목표</Text></View><Text style={styles.cardEmoji}>🎯</Text></View>
            <Text style={styles.goalNumbers}><Text style={styles.goalStrong}>{crewMinutes}</Text> / {teamData.weeklyGoal}분</Text>
            <ProgressBar progress={progress} color={colors.mintDark} track={colors.mint} height={9} />
            <Text style={styles.goalHint}>{remainingMinutes > 0 ? `${remainingMinutes}분만 더 모으면 달성!` : "이번 주 크루 목표 달성! 🎉"}</Text>
          </View>
          <View style={[styles.streakCard, isTablet && styles.halfCard]}>
            <View style={styles.cardTitleRow}><View><Text style={styles.cardEyebrow}>MY STREAK</Text><Text style={styles.cardTitle}>내가 이어온 날</Text></View><Text style={styles.cardEmoji}>🔥</Text></View>
            <Text style={styles.streakNumber}>{streak}<Text style={styles.streakUnit}>일</Text></Text>
            <Text style={styles.goalHint}>{streak > 0 ? "오늘도 한 장만 더 채워봐요" : "오늘 첫 카드로 시작해봐요"}</Text>
            <View style={styles.streakDots}>{Array.from({ length: 10 }).map((_, index) => <View key={index} style={[styles.streakDot, index < streak && styles.streakDotDone]} />)}</View>
          </View>
        </View>

        <View style={[styles.sectionRow, isTablet && styles.sectionRowTablet]}>
          <View style={[styles.sectionColumn, isTablet && styles.halfSection]}>
            <SectionTitle eyebrow="WEEKLY RANKING" title="이번 주 순위" />
            <View style={styles.rankingCard}>{members.map((member) => <View key={member.id} style={styles.rankingLine}><Text style={[styles.rank, member.rank === 1 && styles.rankTop]}>{member.rank === 1 ? "🏆" : member.rank}</Text><View style={[styles.rankingAvatar, { backgroundColor: member.color }]}><Text style={styles.rankingInitial}>{member.initials}</Text></View><View style={{ flex: 1 }}><Text style={styles.rankingName}>{member.name}{member.isMe ? " (나)" : ""}</Text><Text style={styles.rankingMeta}>{member.completedToday ? "오늘 학습 완료" : "아직 시작 전"}</Text></View><Text style={styles.rankingMinutes}>{member.learnedMinutes}<Text style={styles.minutesUnit}>분</Text></Text></View>)}</View>
          </View>
          <View style={[styles.sectionColumn, isTablet && styles.halfSection]}>
            <SectionTitle eyebrow="CREW MISSION" title="이번 주 미션" />
            <View style={styles.missionCard}><IconBadge icon="auto-awesome" color={colors.yellowDark} background={colors.yellow} size={44} /><Text style={styles.missionTitle}>각자 10분씩 공부하기</Text><Text style={styles.missionText}>4명 모두 오늘 학습을 완료하면 크루 보너스 뱃지를 받아요.</Text><View style={styles.missionMembers}><Text style={styles.missionCount}>{completedMembers}/{members.length}명 완료</Text><View style={styles.miniAvatars}>{members.map((member) => <View key={member.id} style={[styles.miniAvatar, { backgroundColor: member.completedToday ? member.color : colors.line }]}><Text style={styles.miniInitial}>{member.initials}</Text></View>)}</View></View></View>
          </View>
        </View>

        <View style={styles.joinCard}><View style={styles.joinIcon}><MaterialIcons name="vpn-key" size={20} color={colors.coralDark} /></View><View style={{ flex: 1 }}><Text style={styles.joinTitle}>친구 크루에 참여하기</Text><Text style={styles.joinText}>초대 코드를 입력하면 바로 함께할 수 있어요.</Text></View>{joined ? <MaterialIcons name="check-circle" size={23} color={colors.mintDark} /> : null}</View>
        <View style={styles.joinRow}><TextInput value={joinCode} onChangeText={setJoinCode} placeholder="예: LB-7H2K9" placeholderTextColor={colors.muted} autoCapitalize="characters" style={styles.joinInput} /><Pressable style={[styles.joinButton, !joinCode && styles.joinButtonDisabled]} disabled={!joinCode} onPress={() => setJoined(true)}><Text style={styles.joinButtonText}>{joined ? "참여 완료" : "참여하기"}</Text></Pressable></View>
        <PrimaryButton label="오늘 학습하러 가기" icon="arrow-forward" onPress={() => router.push("/learn")} style={{ marginTop: 21 }} />
        <Text style={styles.footerHint}>내 순위와 학습 시간은 이 기기에 저장된 기록으로 계산해요. 친구 계정 연동은 다음 업데이트에서 지원할게요.</Text>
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
  headerIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: colors.lavender, alignItems: "center", justifyContent: "center" },
  guildHero: { backgroundColor: colors.purple, borderRadius: 25, padding: 19, shadowColor: colors.purple, shadowOpacity: 0.23, shadowRadius: 15, shadowOffset: { width: 0, height: 9 }, elevation: 4 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 11 },
  guildMark: { width: 47, height: 47, borderRadius: 16, backgroundColor: "#FFFFFF22", alignItems: "center", justifyContent: "center" },
  guildLabel: { color: "colors.onPrimarySoft", fontSize: 10, letterSpacing: 1, fontWeight: "900" },
  guildName: { color: colors.onPrimary, fontSize: 18, fontWeight: "900", marginTop: 3 },
  memberCount: { alignItems: "center", backgroundColor: "#FFFFFF20", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  memberCountNumber: { color: colors.onPrimary, fontSize: 17, fontWeight: "900" },
  memberCountLabel: { color: "colors.onPrimarySoft", fontSize: 10, fontWeight: "700" },
  heroMessage: { color: "colors.onPrimarySoft", fontSize: 12, lineHeight: 18, marginTop: 17, fontWeight: "600" },
  myRankChip: { alignSelf: "flex-start", backgroundColor: "#FFFFFF1F", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, marginTop: 10 },
  myRankText: { color: colors.onPrimary, fontSize: 11, fontWeight: "900" },
  avatarRow: { flexDirection: "row", alignItems: "center", marginTop: 17 },
  memberAvatar: { width: 35, height: 35, borderRadius: 13, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.purple, marginRight: -5 },
  memberInitial: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  avatarCheck: { position: "absolute", right: -3, bottom: -2, width: 13, height: 13, borderRadius: 6.5, backgroundColor: colors.mintDark, borderWidth: 1.5, borderColor: colors.purple, alignItems: "center", justifyContent: "center" },
  addMemberButton: { width: 35, height: 35, borderRadius: 13, backgroundColor: colors.onPrimary, alignItems: "center", justifyContent: "center", marginLeft: 10 },
  codeBox: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#FFFFFF18", borderRadius: 16, paddingHorizontal: 13, paddingVertical: 10, marginTop: 18 },
  codeLabel: { color: "colors.onPrimarySoft", fontSize: 10, fontWeight: "700" },
  codeValue: { color: colors.onPrimary, fontSize: 16, letterSpacing: 1.5, fontWeight: "900", marginTop: 2 },
  codeActions: { flexDirection: "row", gap: 6 },
  codeAction: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 9, backgroundColor: "#FFFFFF20" },
  codeActionText: { color: colors.onPrimary, fontSize: 10, fontWeight: "800" },
  summaryRow: { gap: 11, marginTop: 14 },
  summaryRowTablet: { flexDirection: "row" },
  halfCard: { flex: 1 },
  goalCard: { backgroundColor: colors.mint, borderRadius: 21, padding: 16 },
  streakCard: { backgroundColor: colors.yellow, borderRadius: 21, padding: 16 },
  cardTitleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  cardEyebrow: { color: colors.mintDark, fontSize: 9, letterSpacing: 1, fontWeight: "900" },
  cardTitle: { color: colors.ink, fontSize: 15, fontWeight: "900", marginTop: 5 },
  cardEmoji: { fontSize: 23 },
  goalNumbers: { color: colors.mintDark, fontSize: 14, fontWeight: "800", marginTop: 18, marginBottom: 9 },
  goalStrong: { color: colors.mintDark, fontSize: 24, fontWeight: "900" },
  goalHint: { color: colors.mintDark, fontSize: 11, fontWeight: "700", marginTop: 8 },
  streakNumber: { color: colors.yellowDark, fontSize: 29, fontWeight: "900", marginTop: 14 },
  streakUnit: { fontSize: 13, marginLeft: 2 },
  streakDots: { flexDirection: "row", gap: 5, marginTop: 13 },
  streakDot: { flex: 1, height: 6, borderRadius: 99, backgroundColor: "#FFFFFF90" },
  streakDotDone: { backgroundColor: colors.yellowDark },
  sectionRow: { marginTop: 29 },
  sectionRowTablet: { flexDirection: "row", gap: 13 },
  sectionColumn: { marginBottom: 22 },
  halfSection: { flex: 1 },
  rankingCard: { backgroundColor: colors.paper, borderRadius: 21, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14 },
  rankingLine: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 9, borderBottomWidth: 1, borderBottomColor: colors.line },
  rank: { width: 22, color: colors.muted, textAlign: "center", fontSize: 13, fontWeight: "900" },
  rankTop: { fontSize: 17 },
  rankingAvatar: { width: 32, height: 32, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  rankingInitial: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
  rankingName: { color: colors.ink, fontSize: 13, fontWeight: "900" },
  rankingMeta: { color: colors.muted, fontSize: 10, marginTop: 3, fontWeight: "600" },
  rankingMinutes: { color: colors.purple, fontSize: 15, fontWeight: "900" },
  minutesUnit: { color: colors.muted, fontSize: 10, marginLeft: 2 },
  missionCard: { backgroundColor: colors.paper, borderRadius: 21, borderWidth: 1, borderColor: colors.line, padding: 17 },
  missionTitle: { color: colors.ink, fontSize: 15, fontWeight: "900", marginTop: 15 },
  missionText: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 6, fontWeight: "600" },
  missionMembers: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 19, paddingTop: 13, borderTopWidth: 1, borderTopColor: colors.line },
  missionCount: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  miniAvatars: { flexDirection: "row" },
  miniAvatar: { width: 24, height: 24, borderRadius: 9, alignItems: "center", justifyContent: "center", marginLeft: -4, borderWidth: 1.5, borderColor: colors.paper },
  miniInitial: { color: "#FFFFFF", fontSize: 8, fontWeight: "900" },
  joinCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.coral, borderRadius: 18, padding: 14 },
  joinIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: colors.onPrimary, alignItems: "center", justifyContent: "center" },
  joinTitle: { color: colors.ink, fontSize: 13, fontWeight: "900" },
  joinText: { color: colors.coralDark, fontSize: 11, marginTop: 4, fontWeight: "600" },
  joinRow: { flexDirection: "row", gap: 8, marginTop: 9 },
  joinInput: { flex: 1, height: 48, borderRadius: 15, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, color: colors.ink, fontSize: 13, fontWeight: "800" },
  joinButton: { minWidth: 87, height: 48, borderRadius: 15, backgroundColor: colors.coralDark, alignItems: "center", justifyContent: "center" },
  joinButtonDisabled: { opacity: 0.45 },
  joinButtonText: { color: colors.onPrimary, fontSize: 12, fontWeight: "900" },
  footerHint: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 14, fontWeight: "600" },
});
