import { StyleSheet } from "react-native";
export const styles = StyleSheet.create({
  input: {
    backgroundColor: "#10251e",
    borderRadius: 12,
    color: "#fffdf7",
    fontSize: 18,
    padding: 14,
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  button: {
    backgroundColor: "#30493e",
    borderRadius: 13,
    minHeight: 48,
    minWidth: 56,
    paddingHorizontal: 12,
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: { backgroundColor: "#1c4032", borderRadius: 22, padding: 18, gap: 8 },
  kicker: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#b6eb99",
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.6,
    color: "#fffdf7",
  },
  meter: {
    fontSize: 62,
    fontWeight: "800",
    letterSpacing: -2,
    color: "#fffdf7",
    fontVariant: ["tabular-nums"],
  },
  line: { fontSize: 18, fontWeight: "700", color: "#fffdf7" },
  caption: { fontSize: 15, color: "#c3d7cd" },
  warn: { fontSize: 15, color: "#ffcf87" },
});
