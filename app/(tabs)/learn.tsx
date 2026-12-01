import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { LanguageToggle, Pill, PrimaryButton, ProgressBar, SectionTitle, useLingoPalette } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import { SpeakButton } from "@/components/speak-button";
import { getDailyLearning } from "@/constants/daily-learning";
import {
  LEVELS,
  getCards,
  getLesson,
  levelMeta,
  type Language,
  type LevelId,
} from "@/constants/learning-data";
import { useResponsive } from "@/hooks/use-responsive";
import { useToday } from "@/hooks/use-today";
import { useLearning } from "@/lib/learning-store";
import { getTodayCards } from "@/lib/learning-stats";
import { SPEECH_RATES } from "@/lib/speech";

export default function LearnScreen() {
  const { state, profile, levels, completeCard } = useLearning();
  const today = useToday();
  const dailyLearning = useMemo(() => getDailyLearning(today), [today]);
  const colors = useLingoPalette();
  const { contentMaxWidth, horizontalPadding } = useResponsive();

  const [pickedLanguage, setPickedLanguage] = useState<Language | null>(null);
  const [levelOverrides, setLevelOverrides] = useState<Partial<Record<Language, LevelId>>>({});
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [deckFinished, setDeckFinished] = useState(false);
  const startedAtRef = useRef(Date.now());

  const language = pickedLanguage ?? profile.preferredLanguage;
  const level = levelOverrides[language] ?? levels[language];
  const lesson = getLesson(language, level);
  const deck = useMemo(() => getCards(language, level), [language, level]);
  const card = deck.length > 0 ? deck[Math.min(cardIndex, deck.length - 1)] : undefined;
  const completedInDeck = deck.filter((item) => state.completedCardIds.includes(item.id)).length;
  const deckProgress = deck.length > 0 ? completedInDeck / deck.length : 0;
  const todayCards = getTodayCards(state, today);
  const myLevel = levels[language];

  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    setCardIndex(0);
    setFlipped(false);
    setDeckFinished(false);
  }, [language, level]);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, [cardIndex, language, level]);

  const changeLanguage = (next: Language) => {
    setPickedLanguage(next);
  };

  const changeLevel = (next: LevelId) => {
    setLevelOverrides((current) => ({ ...current, [language]: next }));
  };

  const openCard = (index: number) => {
    setCardIndex(index);
    setFlipped(false);
    setDeckFinished(false);
  };

  const completeCurrentCard = () => {
    if (!card) return;
    const spentMinutes = Math.max(0.3, (Date.now() - startedAtRef.current) / 60000);
    completeCard({ card, minutes: spentMinutes });
    const nextIndex = cardIndex + 1;
    if (nextIndex < deck.length) {
      setCardIndex(nextIndex);
      setFlipped(false);
      setDeckFinished(false);
    } else {
      setDeckFinished(true);
      setFlipped(true);
    }
  };

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={[styles.content, { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>{dailyLearning.displayDate} · {dailyLearning.weekday}</Text>
            <Text style={styles.title}>오늘의 학습</Text>
            <Text style={styles.dateHint}>{lesson.subtitle} · 오늘 {todayCards}개 완료</Text>
          </View>
          <View style={styles.headerIcon}><MaterialIcons name="auto-awesome" size={20} color={colors.purple} /></View>
        </View>

        <LanguageToggle language={language} onChange={changeLanguage} />

        <View style={styles.levelSection}>
          <SectionTitle title="내 레벨에 맞춰 골라요" action="레벨 테스트" onPress={() => router.push("/test")} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.levelRow}>
            {LEVELS.map((item) => {
              const selected = item === level;
              return (
                <Pressable key={item} onPress={() => changeLevel(item)} style={[styles.levelChip, selected && styles.levelChipSelected]}>
                  <Text style={styles.levelEmoji}>{levelMeta[item].emoji}</Text>
                  <View>
                    <Text style={[styles.levelLabel, selected && styles.levelLabelSelected]}>{levelMeta[item].label}</Text>
                    <Text style={[styles.levelSub, selected && styles.levelSubSelected]}>{levelMeta[item].short}</Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.levelHint}>내 레벨은 {levelMeta[myLevel].label} · 설정이나 레벨 테스트에서 바꿀 수 있어요</Text>
        </View>

        <View style={styles.moduleHeader}>
          <Text style={styles.moduleTitle}>{levelMeta[level].emoji} {levelMeta[level].label} 학습 모듈</Text>
          <Text style={styles.moduleCount}>{completedInDeck}/{deck.length || 0}개 완료</Text>
        </View>
        <View style={styles.lessonCard}>
          <View style={styles.lessonCardTop}>
            <Pill color={language === "chinese" ? colors.coral : colors.lavender} textColor={language === "chinese" ? colors.coralDark : colors.purpleDark}>{lesson.category}</Pill>
            <Text style={styles.lessonDuration}><MaterialIcons name="schedule" size={14} color={colors.muted} /> {lesson.duration}</Text>
          </View>
          <Text style={styles.lessonTitle}>{lesson.title}</Text>
          <Text style={styles.lessonSubtitle}>{lesson.subtitle}</Text>
          <View style={styles.lessonBottom}>
            <Text style={styles.lessonItems}><MaterialIcons name="format-list-bulleted" size={14} color={colors.muted} /> {deck.length}개 표현</Text>
            <ProgressBar progress={deckProgress} color={language === "chinese" ? colors.coralDark : colors.purple} track={colors.highlight} height={7} />
          </View>
        </View>

        <SectionTitle eyebrow="REVIEW CARD" title="한 장씩 익혀볼까요?" />

        {card ? (
          <>
            <Pressable style={[styles.flashcard, flipped && styles.flashcardBack]} onPress={() => setFlipped((value) => !value)}>
              <View style={styles.flashcardTop}>
                <Pill color={flipped ? colors.onPrimaryFaint : colors.onPrimary} textColor={flipped ? colors.purpleDark : colors.purple}>{card.category}</Pill>
                <Text style={styles.tapHint}>{cardIndex + 1}/{deck.length} · {flipped ? "탭해서 앞면 보기" : "탭해서 뜻 보기"}</Text>
              </View>
              <View style={styles.flashcardBody}>
                {flipped ? (
                  <>
                    <Text style={styles.flashMeaning}>{card.meaning}</Text>
                    <Text style={styles.flashExample}>{card.example}</Text>
                    <Text style={styles.flashNote}>{card.note ?? "실생활에서 자주 쓰는 표현이에요."}</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.flashPhrase}>{card.phrase}</Text>
                    <Text style={styles.flashPronunciation}>{card.pronunciation}</Text>
                  </>
                )}
              </View>
              <View style={styles.flashcardFooter}>
                <MaterialIcons name="touch-app" size={17} color={flipped ? colors.onPrimarySoft : colors.onPrimaryFaint} />
                <Text style={styles.flashFooterText}>{flipped ? "문장 속에서 다시 확인해요" : "카드를 눌러 뜻을 확인하세요"}</Text>
              </View>
            </Pressable>

            <View style={styles.speakRow}>
              <SpeakButton text={card.phrase} language={language} label="발음 듣기" style={{ flex: 1 }} />
              <SpeakButton text={card.phrase} language={language} rate={SPEECH_RATES.slow} label="천천히" style={{ flex: 1 }} />
            </View>

            <View style={styles.actionRow}>
              <Pressable style={styles.secondaryButton} onPress={() => openCard(cardIndex)}>
                <MaterialIcons name="replay" size={18} color={colors.purple} />
                <Text style={styles.secondaryButtonText}>다시 볼게요</Text>
              </Pressable>
              <PrimaryButton
                label={deckFinished ? "오늘 학습 완료!" : "알았어요"}
                icon={deckFinished ? "check" : "arrow-forward"}
                onPress={deckFinished ? () => openCard(0) : completeCurrentCard}
                style={{ flex: 1 }}
              />
            </View>

            <View style={styles.deckRow}>
              {deck.map((item, index) => {
                const done = state.completedCardIds.includes(item.id);
                const current = index === cardIndex;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => openCard(index)}
                    hitSlop={6}
                    style={[styles.deckDot, done && styles.deckDotDone, current && styles.deckDotCurrent]}
                  >
                    <Text style={[styles.deckDotText, done && styles.deckDotTextDone]}>{index + 1}</Text>
                  </Pressable>
                );
              })}
            </View>

            {deckFinished ? (
              <View style={styles.doneCard}>
                <MaterialIcons name="check-circle" size={20} color={colors.mintDark} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.doneTitle}>이 모듈 {deck.length}개 표현을 다 봤어요</Text>
                  <Text style={styles.doneText}>홈과 진도에 바로 반영됐어요. 다른 레벨이나 언어도 이어서 볼 수 있어요.</Text>
                </View>
              </View>
            ) : null}
          </>
        ) : (
          <View style={styles.lessonCard}><Text style={styles.lessonTitle}>이 레벨 콘텐츠를 준비 중이에요</Text><Text style={styles.lessonSubtitle}>다른 레벨을 선택해도 좋아요. 곧 더 추가할게요!</Text></View>
        )}

        <View style={styles.tipCard}>
          <Text style={styles.tipEmoji}>💡</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>오늘의 팁</Text>
            <Text style={styles.tipText}>{dailyLearning.tip} 표현 하나를 외우기보다, 내 상황에 맞는 문장으로 소리 내어 말해보세요.</Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (colors: ReturnType<typeof useLingoPalette>) => StyleSheet.create({
  content: { width: "100%", alignSelf: "center", paddingTop: 16, paddingBottom: 44 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20, gap: 10 },
  eyebrow: { color: colors.purple, fontSize: 11, fontWeight: "900", letterSpacing: 1.3, marginBottom: 5 },
  title: { color: colors.ink, fontSize: 27, lineHeight: 32, fontWeight: "900" },
  dateHint: { color: colors.muted, fontSize: 12, lineHeight: 18, fontWeight: "600", marginTop: 5, maxWidth: 270 },
  headerIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
  levelSection: { marginTop: 27 },
  levelRow: { gap: 8, paddingBottom: 3 },
  levelChip: { minWidth: 116, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 16, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  levelChipSelected: { backgroundColor: colors.purple, borderColor: colors.purple },
  levelEmoji: { fontSize: 19 },
  levelLabel: { color: colors.ink, fontSize: 12, fontWeight: "900" },
  levelLabelSelected: { color: colors.onPrimary },
  levelSub: { color: colors.muted, fontSize: 10, marginTop: 2, fontWeight: "600" },
  levelSubSelected: { color: colors.onPrimarySoft },
  levelHint: { color: colors.muted, fontSize: 11, fontWeight: "600", marginTop: 9 },
  moduleHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 27, marginBottom: 11 },
  moduleTitle: { color: colors.ink, fontSize: 16, fontWeight: "900" },
  moduleCount: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  lessonCard: { backgroundColor: colors.paper, borderRadius: 21, padding: 17, borderWidth: 1, borderColor: colors.line, marginBottom: 27 },
  lessonCardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  lessonDuration: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  lessonTitle: { color: colors.ink, fontSize: 19, lineHeight: 25, fontWeight: "900", marginTop: 16 },
  lessonSubtitle: { color: colors.muted, fontSize: 13, marginTop: 6, lineHeight: 20, fontWeight: "600" },
  lessonBottom: { marginTop: 18, gap: 9 },
  lessonItems: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  flashcard: { backgroundColor: colors.purple, borderRadius: 25, minHeight: 255, padding: 20, shadowColor: colors.purple, shadowOpacity: 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  flashcardBack: { backgroundColor: colors.purpleDark },
  flashcardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tapHint: { color: colors.onPrimarySoft, fontSize: 11, fontWeight: "700" },
  flashcardBody: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 8, paddingVertical: 22 },
  flashPhrase: { color: colors.onPrimary, fontSize: 27, lineHeight: 36, textAlign: "center", fontWeight: "900" },
  flashPronunciation: { color: colors.onPrimarySoft, fontSize: 13, marginTop: 12, fontWeight: "700", textAlign: "center" },
  flashMeaning: { color: colors.onPrimary, fontSize: 22, lineHeight: 30, textAlign: "center", fontWeight: "900" },
  flashExample: { color: colors.onPrimarySoft, fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 16, fontWeight: "600" },
  flashNote: { color: colors.onPrimaryFaint, fontSize: 11, textAlign: "center", marginTop: 9, fontWeight: "700" },
  flashcardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  flashFooterText: { color: colors.onPrimarySoft, fontSize: 11, fontWeight: "700" },
  speakRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  secondaryButton: { minHeight: 52, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  secondaryButtonText: { color: colors.purple, fontSize: 12, fontWeight: "900" },
  deckRow: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 14 },
  deckDot: { width: 28, height: 28, borderRadius: 11, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  deckDotDone: { backgroundColor: colors.lavender, borderColor: colors.lavender },
  deckDotCurrent: { borderColor: colors.purple, borderWidth: 2 },
  deckDotText: { color: colors.muted, fontSize: 11, fontWeight: "900" },
  deckDotTextDone: { color: colors.purple },
  doneCard: { flexDirection: "row", alignItems: "flex-start", gap: 9, backgroundColor: colors.mint, borderRadius: 18, padding: 14, marginTop: 14 },
  doneTitle: { color: colors.mintDark, fontSize: 13, fontWeight: "900" },
  doneText: { color: colors.mintDark, fontSize: 11, lineHeight: 17, marginTop: 4, fontWeight: "600" },
  tipCard: { flexDirection: "row", gap: 10, padding: 14, backgroundColor: colors.yellow, borderRadius: 18, marginTop: 18, alignItems: "flex-start" },
  tipEmoji: { fontSize: 19 },
  tipTitle: { color: colors.yellowDark, fontSize: 13, fontWeight: "900", marginBottom: 4 },
  tipText: { color: colors.yellowDark, fontSize: 12, lineHeight: 18, fontWeight: "600" },
});
