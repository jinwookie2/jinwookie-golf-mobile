import React from "react";
import { Pressable, Text } from "react-native";
import { useColors } from "../shared/theme";
import { useStyles } from "./styles";

export function Action({
  title,
  onPress,
  disabled = false,
  primary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.action,
        primary && { backgroundColor: colors.primary },
        (pressed || disabled) && { opacity: 0.5 },
      ]}
    >
      <Text
        style={{
          color: primary ? colors.onPrimary : colors.text,
          fontWeight: "700",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
