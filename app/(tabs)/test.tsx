import { MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { IconBadge, PrimaryButton, ProgressBar, SectionTitle, useLingoPalette, type LingoPalette } from "@/components/lingo-ui";
import { ScreenContainer } from "@/components/screen-container";
import { LANGUAGES, languageMeta, levelMeta, testQuestions, type Language, type LevelId } from "@/constants/learning-data";
import { useResponsive } from "@/hooks/use-responsive";
import { recommendLevel } from "@/lib/learning-stats";
import { useLearning } from "@/lib/learning-store";

type TestLanguage = Language | "combined";

type ResultSummary = {
  language: Language;
  correct: number;
  total: number;
  level: LevelId;
};

export default function TestScreen() {
  const colors = useLingoPalette();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { levels, saveTestResults } = useLearning();
  const [testLanguage, setTestLanguage] = useState<TestLanguage>("combined");
  const [started, setStarted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [summary, setSummary] = useState<ResultSummary[]>([]);
  const { contentMaxWidth, horizontalPadding } = useResponsive();

  const questions = useMemo(
    () => testQuestions.filter((item) => testLanguage === "combined" || item.language === testLanguage),
    [testLanguage],
  );
  const current = questions[questionIndex];

  const start = () => {
    setStarted(true);
    setFinished(false);
    setQuestionIndex(0);
    setSelected(null);
    setAnswers({});
    setSummary([]);
  };

  const finish = (answered: Record<string, number>) => {
    const results: Partial<Record<Language, { score: number; total: number; level: LevelId; at: string }>> = {};
    const nextSummary: ResultSummary[] = [];

    LANGUAGES.forEach((language) => {
      const languageQuestions = questions.filter((question) => question.language === language);
      if (languageQuestions.length === 0) return;
      const correct = languageQuestions.filter((question) => answered[question.id] === question.answer).length;
      const level = recommendLevel(correct, languageQuestions.length);
      results[language] = {
        score: correct,
        total: languageQuestions.length,
        level,
        at: new Date().toISOString(),
      };
      nextSummary.push({ language, correct, total: languageQuestions.length, level });
    });

    saveTestResults(results);
    setSummary(nextSummary);
    setFinished(true);
  };

  const next = () => {
    if (selected === null || !current) return;
    const answered = { ...answers, [current.id]: selected };
    setAnswers(answered);
    if (questionIndex === questions.length - 1) {
      finish(answered);
    } else {
      setQuestionIndex((value) => value + 1);
      setSelected(null);
    }
  };

  if (finished) {
    const totalCorrect = summary.reduce((sum, item) => sum + item.correct, 0);
    const totalQuestions = summary.reduce((sum, item) => sum + item.total, 0);
    const mainLevel = summary[0]?.level;
    const orbEmoji = summary.length === 1 && mainLevel ? levelMeta[mainLevel].emoji : "🌏";

    return (
      <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
        <ScrollView contentContainerStyle={[styles.resultContent, { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }]}>
          <View style={styles.resultOrb}><Text style={styles.resultEmoji}>{orbEmoji}</Text></View>
          <Text style={styles.resultEyebrow}>TEST COMPLETE</Text>
          <Text style={styles.resultTitle}>지금 시작하기 좋은 레벨은</Text>
          <View style={styles.resultRows}>
            {summary.map((item) => (
              <View key={item.language} style={styles.resultRow}>
                <Text style={styles.resultRowFlag}>{languageMeta[item.language].flag}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultRowLanguage}>{languageMeta[item.language].label}</Text>
                  <Text style={styles.resultRowScore}>{item.correct}/{item.total} 정답</Text>
                </View>
                <Text style={styles.resultRowLevel}>{levelMeta[item.level].label}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.resultDescription}>결과 레벨이 내 레벨로 저장됐어요. 홈과 학습 탭에 바로 반영돼요.{`\n`}중급 이상 콘텐츠도 미리 맛볼 수 있어요.</Text>
          <View style={styles.scoreCard}>
            <View><Text style={styles.scoreLabel}>나의 점수</Text><Text style={styles.scoreValue}>{totalCorrect}<Text style={styles.scoreTotal}> / {totalQuestions}</Text></Text></View>
            <View style={styles.scoreBadge}><MaterialIcons name="auto-awesome" size={16} color={colors.purple} /><Text style={styles.scoreBadgeText}>{totalQuestions > 0 && totalCorrect / totalQuestions >= 0.75 ? "아주 좋아요" : "좋은 출발"}</Text></View>
          </View>
          <PrimaryButton label="학습 시작하기" icon="arrow-forward" onPress={() => router.push("/learn")} />
          <Pressable style={styles.retryButton} onPress={start}><Text style={styles.retryText}>다시 테스트하기</Text></Pressable>
        </ScrollView>
      </ScreenContainer>
    );
  }

  if (started && current) {
    const progress = (questionIndex + 1) / questions.length;
    return (
      <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
        <ScrollView contentContainerStyle={[styles.content, { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }]}>
          <View style={styles.testTop}><Pressable onPress={() => setStarted(false)} hitSlop={10}><MaterialIcons name="close" size={23} color={colors.ink} /></Pressable><Text style={styles.testCount}>{questionIndex + 1} / {questions.length}</Text><Text style={styles.testLang}>{current.language === "chinese" ? "🇨🇳" : "🇺🇸"}</Text></View>
          <ProgressBar progress={progress} color={colors.purple} track={colors.lavender} height={8} />
          <View style={styles.questionCard}><Text style={styles.questionTag}>{current.level === "upper" ? "중급 이상 표현" : "기초 체크"}</Text><Text style={styles.questionPrompt}>{current.prompt}</Text><Text style={styles.questionHint}>{current.hint}</Text></View>
          <Text style={styles.answerLabel}>정답을 골라주세요</Text>
          <View style={styles.options}>
            {current.options.map((option, index) => {
              const isSelected = selected === index;
              return (
                <Pressable key={option} style={[styles.option, isSelected && styles.optionSelected]} onPress={() => setSelected(index)}>
                  <View style={[styles.optionIndex, isSelected && styles.optionIndexSelected]}><Text style={[styles.optionIndexText, isSelected && styles.optionIndexTextSelected]}>{String.fromCharCode(65 + index)}</Text></View>
                  <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{option}</Text>
                  {isSelected ? <MaterialIcons name="check-circle" size={20} color={colors.purple} /> : null}
                </Pressable>
              );
            })}
          </View>
          <PrimaryButton label={questionIndex === questions.length - 1 ? "결과 보기" : "다음 문제"} icon="arrow-forward" onPress={next} style={{ marginTop: 22, opacity: selected === null ? 0.45 : 1 }} />
        </ScrollView>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer containerClassName="bg-background" safeAreaClassName="bg-background">
      <ScrollView contentContainerStyle={[styles.content, { maxWidth: contentMaxWidth, paddingHorizontal: horizontalPadding }]}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>FIND YOUR LEVEL</Text><Text style={styles.title}>내 레벨을 알아볼까요?</Text></View><IconBadge icon="quiz" color={colors.coralDark} background={colors.coral} size={45} /></View>
        <View style={styles.hero}>
          <View style={styles.heroSticker}><Text style={styles.heroEmoji}>🧭</Text></View>
          <Text style={styles.heroTitle}>딱 2분이면 충분해요</Text>
          <Text style={styles.heroText}>몇 가지 표현을 보고 답하면{`\n`}나에게 맞는 시작점을 추천해드려요.</Text>
          <View style={styles.featureList}><View style={styles.featureItem}><IconBadge icon="timer" color={colors.purple} background={colors.paper} size={34} /><Text style={styles.featureText}>약 2분</Text></View><View style={styles.featureItem}><IconBadge icon="language" color={colors.purple} background={colors.paper} size={34} /><Text style={styles.featureText}>영어·중국어</Text></View><View style={styles.featureItem}><IconBadge icon="insights" color={colors.purple} background={colors.paper} size={34} /><Text style={styles.featureText}>맞춤 추천</Text></View></View>
        </View>
        <SectionTitle title="어떤 언어를 먼저 볼까요?" />
        <View style={styles.languageCards}>
          <Pressable style={[styles.languageCard, testLanguage === "combined" && styles.languageCardSelected]} onPress={() => setTestLanguage("combined")}><Text style={styles.languageCardEmoji}>🌏</Text><View style={{ flex: 1 }}><Text style={styles.languageCardTitle}>영어 + 중국어</Text><Text style={styles.languageCardSub}>두 언어를 함께 확인해요</Text></View>{testLanguage === "combined" ? <MaterialIcons name="check-circle" size={21} color={colors.purple} /> : null}</Pressable>
          <Pressable style={[styles.languageCard, testLanguage === "chinese" && styles.languageCardSelected]} onPress={() => setTestLanguage("chinese")}><Text style={styles.languageCardEmoji}>🇨🇳</Text><View style={{ flex: 1 }}><Text style={styles.languageCardTitle}>중국어 먼저</Text><Text style={styles.languageCardSub}>유학 준비에 바로 맞춰요</Text></View>{testLanguage === "chinese" ? <MaterialIcons name="check-circle" size={21} color={colors.purple} /> : null}</Pressable>
          <Pressable style={[styles.languageCard, testLanguage === "english" && styles.languageCardSelected]} onPress={() => setTestLanguage("english")}><Text style={styles.languageCardEmoji}>🇺🇸</Text><View style={{ flex: 1 }}><Text style={styles.languageCardTitle}>영어 먼저</Text><Text style={styles.languageCardSub}>기초부터 차근차근 확인해요</Text></View>{testLanguage === "english" ? <MaterialIcons name="check-circle" size={21} color={colors.purple} /> : null}</Pressable>
        </View>
        <View style={styles.myLevelCard}>
          <Text style={styles.myLevelLabel}>지금 저장된 내 레벨</Text>
          <View style={styles.myLevelRow}><Text style={styles.myLevelText}>🇨🇳 중국어 {levelMeta[levels.chinese].label}</Text><Text style={styles.myLevelDivider}>·</Text><Text style={styles.myLevelText}>🇺🇸 영어 {levelMeta[levels.english].label}</Text></View>
        </View>
        <PrimaryButton label="테스트 시작하기" icon="arrow-forward" onPress={start} style={{ marginTop: 18 }} />
        <Text style={styles.bottomHint}>정답을 몰라도 괜찮아요. 현재 실력을 확인하는 시간이에요.</Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const createStyles = (colors: LingoPalette) =>
  StyleSheet.create({
  content: { width: "100%", alignSelf: "center", paddingTop: 16, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 },
  eyebrow: { color: colors.purple, fontSize: 11, fontWeight: "900", letterSpacing: 1.2, marginBottom: 5 },
  title: { color: colors.ink, fontSize: 25, lineHeight: 31, fontWeight: "900" },
  hero: { backgroundColor: colors.coral, borderRadius: 25, padding: 20, alignItems: "center", marginBottom: 28 },
  heroSticker: { width: 62, height: 62, borderRadius: 22, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", marginTop: -2, marginBottom: 14 },
  heroEmoji: { fontSize: 31 },
  heroTitle: { color: colors.ink, fontSize: 21, fontWeight: "900" },
  heroText: { color: colors.coralDark, textAlign: "center", fontSize: 13, lineHeight: 20, marginTop: 8, fontWeight: "600" },
  featureList: { flexDirection: "row", width: "100%", justifyContent: "space-around", marginTop: 19 },
  featureItem: { alignItems: "center", gap: 6 },
  featureText: { color: colors.coralDark, fontSize: 11, fontWeight: "900" },
  languageCards: { gap: 9 },
  languageCard: { flexDirection: "row", alignItems: "center", gap: 11, padding: 13, borderRadius: 17, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  languageCardSelected: { borderColor: colors.purple, backgroundColor: colors.subtle },
  languageCardEmoji: { fontSize: 24 },
  languageCardTitle: { color: colors.ink, fontSize: 14, fontWeight: "900" },
  languageCardSub: { color: colors.muted, fontSize: 11, marginTop: 3, fontWeight: "600" },
  myLevelCard: { backgroundColor: colors.lavender, borderRadius: 16, padding: 13, marginTop: 14 },
  myLevelLabel: { color: colors.purpleDark, fontSize: 10, fontWeight: "900", letterSpacing: 0.6 },
  myLevelRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 6 },
  myLevelText: { color: colors.ink, fontSize: 12, fontWeight: "800" },
  myLevelDivider: { color: colors.muted, fontSize: 12 },
  bottomHint: { color: colors.muted, fontSize: 11, textAlign: "center", lineHeight: 18, marginTop: 13, fontWeight: "600" },
  testTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  testCount: { color: colors.ink, fontSize: 14, fontWeight: "900" },
  testLang: { fontSize: 18 },
  questionCard: { backgroundColor: colors.lavender, borderRadius: 23, padding: 20, marginTop: 24, minHeight: 200, justifyContent: "center" },
  questionTag: { alignSelf: "flex-start", color: colors.purpleDark, fontSize: 11, fontWeight: "900", backgroundColor: colors.paper, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 5 },
  questionPrompt: { color: colors.ink, fontSize: 22, lineHeight: 30, fontWeight: "900", marginTop: 18 },
  questionHint: { color: colors.muted, fontSize: 12, marginTop: 9, fontWeight: "700" },
  answerLabel: { color: colors.ink, fontSize: 14, fontWeight: "900", marginTop: 25, marginBottom: 10 },
  options: { gap: 9 },
  option: { minHeight: 57, flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 12, borderRadius: 17, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  optionSelected: { borderColor: colors.purple, backgroundColor: colors.subtle },
  optionIndex: { width: 30, height: 30, borderRadius: 11, backgroundColor: colors.subtle, alignItems: "center", justifyContent: "center" },
  optionIndexSelected: { backgroundColor: colors.lavender },
  optionIndexText: { color: colors.muted, fontSize: 12, fontWeight: "900" },
  optionIndexTextSelected: { color: colors.purple },
  optionText: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19, fontWeight: "700" },
  optionTextSelected: { color: colors.purpleDark, fontWeight: "900" },
  resultContent: { width: "100%", alignSelf: "center", paddingTop: 44, paddingBottom: 48, alignItems: "center" },
  resultOrb: { width: 100, height: 100, borderRadius: 36, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  resultEmoji: { fontSize: 49 },
  resultEyebrow: { color: colors.purple, fontSize: 11, fontWeight: "900", letterSpacing: 1.4 },
  resultTitle: { color: colors.ink, fontSize: 18, fontWeight: "800", marginTop: 17 },
  resultRows: { alignSelf: "stretch", gap: 9, marginTop: 16 },
  resultRow: { flexDirection: "row", alignItems: "center", gap: 11, backgroundColor: colors.paper, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 14 },
  resultRowFlag: { fontSize: 26 },
  resultRowLanguage: { color: colors.ink, fontSize: 13, fontWeight: "900" },
  resultRowScore: { color: colors.muted, fontSize: 11, marginTop: 3, fontWeight: "600" },
  resultRowLevel: { color: colors.purple, fontSize: 19, fontWeight: "900" },
  resultDescription: { color: colors.muted, fontSize: 13, lineHeight: 21, textAlign: "center", marginTop: 14, fontWeight: "600" },
  scoreCard: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.paper, borderRadius: 19, borderWidth: 1, borderColor: colors.line, padding: 17, marginVertical: 22 },
  scoreLabel: { color: colors.muted, fontSize: 11, fontWeight: "800" },
  scoreValue: { color: colors.ink, fontSize: 27, fontWeight: "900", marginTop: 2 },
  scoreTotal: { color: colors.muted, fontSize: 15 },
  scoreBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.lavender, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 },
  scoreBadgeText: { color: colors.purpleDark, fontSize: 11, fontWeight: "900" },
  retryButton: { paddingVertical: 16 },
  retryText: { color: colors.muted, fontSize: 13, fontWeight: "800" },
});
