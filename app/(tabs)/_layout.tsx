import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { useLingoPalette } from "@/components/lingo-ui";

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const colors = useLingoPalette();
  const bottomPadding = Platform.OS === "web" ? 10 : Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.purple,
        tabBarInactiveTintColor: colors.muted,
        tabBarButton: HapticTab,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "800", marginBottom: 2 },
        tabBarStyle: {
          paddingTop: 7,
          paddingBottom: bottomPadding,
          height: 59 + bottomPadding,
          backgroundColor: colors.paper,
          borderTopColor: colors.line,
          borderTopWidth: 1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "홈",
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="home-filled" size={24} color={typeof color === "string" ? color : colors.purple} />
          ),
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: "학습",
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="menu-book" size={23} color={typeof color === "string" ? color : colors.purple} />
          ),
        }}
      />
      <Tabs.Screen
        name="test"
        options={{
          title: "레벨 테스트",
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="fact-check" size={23} color={typeof color === "string" ? color : colors.purple} />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: "진도",
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="insights" size={24} color={typeof color === "string" ? color : colors.purple} />
          ),
        }}
      />
      <Tabs.Screen
        name="team"
        options={{
          title: "크루",
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="groups" size={24} color={typeof color === "string" ? color : colors.purple} />
          ),
        }}
      />
    </Tabs>
  );
}
