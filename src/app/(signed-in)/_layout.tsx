import { Stack } from "expo-router";
import { useAuth } from "@clerk/expo";
import { GolfProvider } from "../../GolfProvider";
import { useColors } from "../../components/shared/theme";

export const unstable_settings = { initialRouteName: "(tabs)" };

export default function GolfLayout() {
  const { userId } = useAuth();
  const colors = useColors();
  if (!userId) return null;
  return (
    <GolfProvider key={userId} owner={userId}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="round/new" />
        <Stack.Screen name="round/[id]" />
        <Stack.Screen name="bag" />
      </Stack>
    </GolfProvider>
  );
}
