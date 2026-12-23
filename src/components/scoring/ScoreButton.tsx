import { useColors } from "../shared/theme";
import React from "react";
import { Pressable, Text } from "react-native";
import { useStyles } from "./scoringStyles";
export function ScoreButton({
  title,
  on,
  press,
  disabled = false,
  hint,
}: {
  title: string;
  on?: boolean;
  press: () => void;
  disabled?: boolean;
  hint?: string;
}) {
  const s = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? title}
      accessibilityState={{ selected: !!on, disabled }}
      disabled={disabled}
      onPress={press}
      style={[s.key, on && s.on, disabled && { opacity: 0.35 }]}
    >
      <Text style={[s.text, on && { color: colors.onPrimary }]}>{title}</Text>
    </Pressable>
  );
}
