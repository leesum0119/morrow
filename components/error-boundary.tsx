import { Component, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { getPalette, DEFAULT_ACCENT } from "@/constants/theme";
import { recordCrash } from "@/lib/crash-log";

type Props = { children: ReactNode };
type State = { error: Error | null; componentStack: string };

/**
 * 렌더 중에 난 오류를 잡아서 앱이 조용히 꺼지지 않게 한다.
 *
 * 릴리즈 APK에서는 오류가 나도 아무 표시 없이 화면이 비거나 앱이 닫히기 때문에,
 * 여기서 잡은 오류는 화면에 그대로 보여 주고 기기에도 남겨 둔다(설정 → 앱 진단).
 */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null, componentStack: "" };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    const componentStack = info?.componentStack ?? "";
    this.setState({ componentStack });
    void recordCrash("render", error, componentStack);
  }

  private reset = () => {
    this.setState({ error: null, componentStack: "" });
  };

  render() {
    const { error, componentStack } = this.state;
    if (!error) return this.props.children;

    const colors = getPalette(DEFAULT_ACCENT, "light");
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.emoji]}>🛠️</Text>
          <Text style={[styles.title, { color: colors.ink }]}>화면을 그리다 문제가 생겼어요</Text>
          <Text style={[styles.lead, { color: colors.muted }]}>
            앱이 꺼지지 않도록 여기서 멈췄어요. 아래 내용을 캡처해서 보내주시면 바로 고칠 수
            있어요.
          </Text>

          <View style={[styles.card, { backgroundColor: colors.paper, borderColor: colors.line }]}>
            <Text style={[styles.cardLabel, { color: colors.purpleDark }]}>오류 내용</Text>
            <Text style={[styles.message, { color: colors.ink }]} selectable>
              {error.message || String(error)}
            </Text>
            {componentStack ? (
              <Text style={[styles.stack, { color: colors.muted }]} selectable>
                {componentStack.trim().slice(0, 1200)}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={this.reset}
            style={[styles.button, { backgroundColor: colors.purple }]}
            accessibilityRole="button"
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>다시 시도</Text>
          </Pressable>
          <Text style={[styles.hint, { color: colors.muted }]}>
            계속 같은 화면이 나오면 앱을 완전히 종료했다가 다시 열어 주세요.
            {Platform.OS === "web" ? " 웹에서는 새로고침해도 돼요." : ""}
          </Text>
        </ScrollView>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 40, maxWidth: 560, width: "100%", alignSelf: "center" },
  emoji: { fontSize: 40, textAlign: "center" },
  title: { fontSize: 21, lineHeight: 28, fontWeight: "900", textAlign: "center", marginTop: 14 },
  lead: { fontSize: 13, lineHeight: 20, fontWeight: "600", textAlign: "center", marginTop: 10 },
  card: { marginTop: 20, borderRadius: 18, borderWidth: 1, padding: 16 },
  cardLabel: { fontSize: 11, fontWeight: "900", letterSpacing: 0.6, marginBottom: 8 },
  message: { fontSize: 13, lineHeight: 20, fontWeight: "700" },
  stack: { fontSize: 10, lineHeight: 15, marginTop: 12, fontWeight: "600" },
  button: { minHeight: 50, borderRadius: 16, alignItems: "center", justifyContent: "center", marginTop: 22 },
  buttonText: { fontSize: 15, fontWeight: "900" },
  hint: { fontSize: 11, lineHeight: 17, fontWeight: "600", textAlign: "center", marginTop: 12 },
});
