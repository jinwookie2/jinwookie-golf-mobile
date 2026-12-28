import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { Platform, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dark, useColors } from "../../../components/shared/theme";

const tabs = [
  ["index", "Home", "home", "home-outline"],
  ["rounds", "Rounds", "golf", "golf-outline"],
  ["account", "Account", "person", "person-outline"],
] as const;

export default function TabLayout() {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarActiveBackgroundColor: colors.selected + "DC",
        tabBarItemStyle: {
          borderRadius: 28,
          overflow: "hidden",
          paddingVertical: 3,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" },
        tabBarStyle: {
          position: "absolute",
          bottom: bottom + 10,
          marginHorizontal: 18,
          height: 70,
          paddingTop: 6,
          paddingHorizontal: 6,
          paddingBottom: 6,
          borderTopWidth: 0,
          borderRadius: 35,
          backgroundColor: "transparent",
          shadowColor: "#061A10",
          shadowOpacity: 0.2,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 5 },
          elevation: 0,
        },
        tabBarBackground: () => (
          <BlurView
            tint={colors === dark ? "dark" : "light"}
            intensity={65}
            experimentalBlurMethod={
              Platform.OS === "android" && Platform.Version >= 31
                ? "dimezisBlurView"
                : "none"
            }
            style={{
              ...StyleSheet.absoluteFillObject,
              overflow: "hidden",
              borderRadius: 35,
              backgroundColor: colors.card + "99",
              borderWidth: 1,
              borderColor: colors.border + "AA",
              borderTopColor: "#FFFFFF99",
            }}
          />
        ),
      }}
    >
      {tabs.map(([name, title, filled, outline]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? filled : outline}
                size={23}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
