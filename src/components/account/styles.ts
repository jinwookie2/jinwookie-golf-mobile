import { StyleSheet } from "react-native";
import { themed } from "../shared/theme";

export const useStyles = themed((colors) =>
  StyleSheet.create({
    profile: { flexDirection: "row", alignItems: "center", gap: 12 },
    panel: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 18,
      gap: 14,
    },
    title: { color: colors.text, fontSize: 28, fontWeight: "800" },
    body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
    action: {
      backgroundColor: colors.secondary,
      borderRadius: 13,
      minHeight: 48,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 12,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      borderRadius: 12,
      color: colors.text,
      minHeight: 52,
      fontSize: 17,
      paddingHorizontal: 14,
    },
  }),
);
