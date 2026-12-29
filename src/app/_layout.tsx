import { useNetworkState } from "expo-network";
import React, { useEffect } from "react";
import { View, Pressable, Text, StatusBar } from "react-native";
import { dark, light, Theme, useColors } from "../components/shared/theme";
import { useStyles } from "../components/shared/styles";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Account } from "../components/account/Account";
import { db, stop } from "../activity";
import { Stack } from "expo-router";
import { useAuth } from "@clerk/expo";
export default function RootLayout() {
  const [day, setDay] = React.useState(() => {
    db.execSync(
      "CREATE TABLE IF NOT EXISTS preferences(key TEXT PRIMARY KEY,value TEXT NOT NULL)",
    );
    return (
      db.getFirstSync<{ value: string }>(
        "SELECT value FROM preferences WHERE key='theme'",
      )?.value === "light"
    );
  });
  function toggle() {
    db.runSync(
      "INSERT OR REPLACE INTO preferences(key,value) VALUES('theme',?)",
      day ? "dark" : "light",
    );
    setDay(!day);
  }
  return (
    <Theme.Provider value={day ? light : dark}>
      <Account>
        <Shell toggle={toggle} />
      </Account>
    </Theme.Provider>
  );
}
function Shell({ toggle }: { toggle: () => void }) {
  const colors = useColors();
  const s = useStyles();
  const network = useNetworkState();
  const day = colors === light;
  const { isLoaded, isSignedIn, userId } = useAuth();
  useEffect(() => {
    void stop().catch(() => {});
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <StatusBar
          barStyle={day ? "dark-content" : "light-content"}
          backgroundColor={colors.background}
        />
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 18,
            borderBottomWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={s.kicker}>⚑ JINWOOKIE GOLF</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              day ? "Switch to dark theme" : "Switch to light theme"
            }
            onPress={toggle}
            style={{
              width: 48,
              height: 48,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: colors.primary, fontSize: 26 }}>
              {day ? "☾" : "☀"}
            </Text>
          </Pressable>
        </View>

        {network.isConnected && network.isInternetReachable ? (
          isLoaded && <Routes signedIn={!!isSignedIn && !!userId} />
        ) : (
          <Text style={s.warn}>
            {network.isConnected === undefined
              ? "Checking connection…"
              : "Connect to the internet to use Jinwookie Golf."}
          </Text>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Routes({ signedIn }: { signedIn: boolean }) {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(signed-in)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
