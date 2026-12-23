import React, { useEffect } from "react";
import { View, Pressable, Text, ScrollView, StatusBar } from "react-native";
import { dark, light, Theme, useColors } from "./src/components/shared/theme";
import { useStyles } from "./src/components/shared/styles";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Account } from "./src/components/account/Account";
import { db, stop } from "./src/activity";
import { Golf } from "./src/components/rounds/Golf";
export default function App() {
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
      <Shell toggle={toggle} />
    </Theme.Provider>
  );
}
function Shell({ toggle }: { toggle: () => void }) {
  const colors = useColors();
  const s = useStyles();
  const day = colors === light;
  const scroll = React.useRef<ScrollView>(null);
  useEffect(() => {
    void stop().catch(() => {});
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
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
        <ScrollView
          automaticallyAdjustKeyboardInsets
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 48 }}
        >
          <Account
            play={(owner, account) => (
              <Golf
                scroll={scroll}
                key={owner}
                owner={owner}
                account={account}
              />
            )}
          />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
