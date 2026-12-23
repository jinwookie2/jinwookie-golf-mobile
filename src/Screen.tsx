import React from "react";
import { ScrollView } from "react-native";
import { useColors } from "./components/shared/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";
export function Screen({
  children,
  scroll,
}: React.PropsWithChildren<{ scroll?: React.RefObject<ScrollView | null> }>) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      automaticallyAdjustKeyboardInsets
      ref={scroll}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: 18,
        gap: 12,
        paddingBottom: 48 + bottom,
      }}
    >
      {children}
    </ScrollView>
  );
}
