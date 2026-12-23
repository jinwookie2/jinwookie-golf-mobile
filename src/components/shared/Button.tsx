import { useColors } from "./theme";
import React from "react";
import { Pressable, Text } from "react-native";
import { useStyles } from "./styles";
export function Button({
  hint,
  club = false,
  label,
  action,
  primary = false,
  disabled = false,
}: {
  label: string;
  hint?: string;
  club?: boolean;
  action: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  const s = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => [
        s.button,
        club && {
          flexBasis: "22%",
          flexGrow: 0,
          minHeight: 52,
          paddingHorizontal: 4,
        },
        primary && { backgroundColor: colors.primary },
        (pressed || disabled) && { opacity: 0.42 },
      ]}
    >
      <Text
        style={{
          textAlign: "center",
          fontWeight: "700",
          color: primary ? colors.onPrimary : colors.text,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
