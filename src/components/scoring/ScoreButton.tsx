import React from "react";
import { Pressable, Text } from "react-native";
import { styles as s } from "./scoringStyles";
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? title}
      accessibilityState={{ selected: !!on, disabled }}
      disabled={disabled}
      onPress={press}
      style={[s.key, on && s.on, disabled && { opacity: 0.35 }]}
    >
      <Text style={[s.text, on && { color: "#10251e" }]}>{title}</Text>
    </Pressable>
  );
}
