import React, { useState } from "react";
import { Text, View } from "react-native";
import { useAuth, useUser } from "@clerk/expo";
import { Action } from "./Action";
import { useStyles } from "./styles";

export function Profile() {
  const styles = useStyles();
  const { signOut } = useAuth();
  const { user } = useUser();
  const [error, setError] = useState(false);
  return (
    <View style={styles.profile}>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} ellipsizeMode="middle" style={styles.body}>
          {user?.primaryEmailAddress?.emailAddress || "Signed in"}
        </Text>
        {error && (
          <Text style={styles.body}>
            Could not sign out. Reconnect and try again.
          </Text>
        )}
      </View>
      <Action
        title="Sign out"
        onPress={async () => {
          try {
            await signOut();
          } catch {
            setError(true);
          }
        }}
      />
    </View>
  );
}
