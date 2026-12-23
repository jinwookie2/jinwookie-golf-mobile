import React from "react";
import { Pressable, Text } from "react-native";
import { styles as s } from "./styles";
export function Button({
  hint,
  label,
  action,
  primary = false,
  disabled = false,
}: {
  label: string;
  hint?: string;
  action: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => [
        s.button,
        primary && { backgroundColor: "#b6eb99" },
        (pressed || disabled) && { opacity: 0.42 },
      ]}
    >
      <Text
        style={{ fontWeight: "700", color: primary ? "#143626" : "#f7faf1" }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
