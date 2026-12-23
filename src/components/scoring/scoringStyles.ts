import { StyleSheet } from "react-native";
export const labels = ["Putts", "Chips", "Bunker", "Penalties"];
export const styles = StyleSheet.create({
  panel: { backgroundColor: "#1c4032", padding: 14, gap: 12, borderRadius: 18 },
  table: { borderRadius: 14, overflow: "hidden", backgroundColor: "#234735" },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  key: {
    minWidth: 44,
    flexGrow: 1,
    minHeight: 46,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    backgroundColor: "#365c49",
    borderRadius: 12,
  },
  on: { backgroundColor: "#b6eb99" },
  label: { color: "#fffdf7", fontSize: 17, fontWeight: "700", flexGrow: 1 },
  text: { color: "#fffdf7", fontSize: 15, fontWeight: "600" },
  note: { color: "#c3d7cd", fontSize: 14, lineHeight: 20 },
  number: {
    color: "#b6eb99",
    textAlign: "center",
    fontSize: 21,
    fontWeight: "800",
    minWidth: 30,
  },
  cells: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  cell: {
    flex: 1,
    textAlign: "center",
    color: "#fffdf7",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
});
