import { themed } from "../shared/theme";
import { StyleSheet } from "react-native";
export const holeWidth = 46;
export const labels = ["Putts", "Chips", "Bunker", "Penalties"];
export const useStyles = themed((colors) =>
  StyleSheet.create({
    panel: {
      backgroundColor: colors.card,
      padding: 14,
      gap: 12,
      borderRadius: 18,
    },
    table: {
      flexDirection: "row",
      borderRadius: 14,
      overflow: "hidden",
      backgroundColor: colors.secondary,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 6,
    },
    key: {
      minWidth: 44,
      flexGrow: 1,
      minHeight: 46,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 8,
      backgroundColor: colors.secondary,
      borderRadius: 12,
    },
    on: { backgroundColor: colors.primary },
    label: { color: colors.text, fontSize: 17, fontWeight: "700", flexGrow: 1 },
    text: { color: colors.text, fontSize: 15, fontWeight: "600" },
    note: { color: colors.muted, fontSize: 14, lineHeight: 20 },
    number: {
      color: colors.primary,
      textAlign: "center",
      fontSize: 21,
      fontWeight: "800",
      minWidth: 30,
    },
    cells: { width: holeWidth },
    cell: {
      height: 34,
      lineHeight: 34,
      textAlign: "center",
      color: colors.text,
      fontSize: 13,
      fontVariant: ["tabular-nums"],
    },
  }),
);
