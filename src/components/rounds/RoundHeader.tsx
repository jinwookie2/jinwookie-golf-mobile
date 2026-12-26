import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Round } from "../../round";
import { useColors } from "../shared/theme";
import { useStyles } from "../shared/styles";
import { date } from "./date";
import { confirmDelete } from "./confirmDelete";

export function RoundHeader({
  round, busy, enabled, toggleSteps, leave,
}: {
  round: Round;
  busy: boolean;
  enabled: boolean;
  toggleSteps: (enabled: boolean) => void;
  leave: (remove: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const colors = useColors();
  const s = useStyles();
  const { bottom } = useSafeAreaInsets();

  function icon(name: keyof typeof Ionicons.glyphMap, label: string, action: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={busy}
        onPress={action}
        style={({ pressed }) => [styles.icon, (pressed || busy) && { opacity: 0.45 }]}
      >
        <Ionicons name={name} size={26} color={colors.text} />
      </Pressable>
    );
  }

  return (
    <View style={styles.row}>
      {icon("arrow-back", "Back to rounds", () => leave(false))}
      <Text style={[s.caption, { flex: 1, textAlign: "center" }]}>
        {round.tee.color.toUpperCase()} · {date(round)}
      </Text>
      {icon("settings-outline", "Round settings", () => setOpen(true))}
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={close} />
          <View style={[styles.sheet, { backgroundColor: colors.card, paddingBottom: bottom + 20 }]}>
            <View style={styles.row}>
              <Text accessibilityRole="header" style={s.title}>Round settings</Text>
              {icon("close", "Close settings", close)}
            </View>
            {!round.finished && (
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.line}>Track steps</Text>
                  <Text style={s.caption}>Turning this off keeps your recorded steps.</Text>
                </View>
                <Switch accessibilityLabel="Track steps" value={enabled} onValueChange={toggleSteps} />
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete round"
              style={[styles.delete, { borderTopColor: colors.border }]}
              onPress={() => confirmDelete(round, () => {
                close();
                leave(true);
              })}
            >
              <Ionicons name="trash-outline" size={22} color={colors.pin} />
              <Text style={[s.line, { color: colors.pin }]}>Delete round</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  icon: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 20 },
  delete: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, paddingVertical: 16 },
});
