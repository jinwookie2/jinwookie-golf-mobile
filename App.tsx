import React, { useEffect } from "react";
import { Text, ScrollView, StatusBar } from "react-native";
import { styles as s } from "./src/components/shared/styles";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Account } from "./src/components/account/Account";
import { stop } from "./src/activity";
import { Golf } from "./src/components/rounds/Golf";
export default function App() {
  const scroll = React.useRef<ScrollView>(null);
  useEffect(() => {
    void stop().catch(() => {});
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#10251e" }}>
        <StatusBar barStyle="light-content" />
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 48 }}
        >
          <Text style={s.kicker}>⚑ JINWOOKIE GOLF</Text>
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
