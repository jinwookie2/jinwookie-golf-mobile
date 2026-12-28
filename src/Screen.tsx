import { useSegments } from "expo-router";
import React from "react";
import { ScrollView } from "react-native";
import { useColors } from "./components/shared/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
export function Screen({
  children,
  scroll,
  refreshControl,
}: React.PropsWithChildren<{
  scroll?: React.RefObject<ScrollView | null>;
  refreshControl?: React.ComponentProps<typeof ScrollView>["refreshControl"];
}>) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  const hasTabs = useSegments().some((segment) => segment === "(tabs)");
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      automaticallyAdjustKeyboardInsets
      ref={scroll}
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: 18,
        gap: 12,
        paddingBottom: (hasTabs ? 100 : 48) + bottom,
      }}
    >
      {children}
    </ScrollView>
  );
}
