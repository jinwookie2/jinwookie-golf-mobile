import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { Round } from "../../round";
import { useColors } from "../shared/theme";
import { useStyles } from "../shared/styles";
import { date } from "./date";
import { confirmDelete } from "./confirmDelete";

export function RoundHeader({
  round, busy, leave,
}: {
  round: Round;
  busy: boolean;
  leave: (remove: boolean) => void;
}) {
  const colors = useColors();
  const s = useStyles();

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to rounds"
        disabled={busy}
        onPress={() => leave(false)}
        style={styles.icon}
      >
        <Ionicons name="arrow-back" size={26} color={colors.text} />
      </Pressable>
      <Text style={[s.caption, { flex: 1, textAlign: "center" }]}>
        {round.tee.color.toUpperCase()} · {date(round)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete round"
        disabled={busy}
        onPress={() => confirmDelete(round, () => leave(true))}
        style={styles.icon}
      >
        <Ionicons name="trash-outline" size={22} color={colors.pin} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
});
