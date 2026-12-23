import { NativeTabs, Label, Icon } from "expo-router/unstable-native-tabs";
import { useColors } from "../../../components/shared/theme";
export default function Tabs() {
  const colors = useColors();
  return (
    <NativeTabs
      tintColor={colors.primary}
      backgroundColor={colors.card}
      labelStyle={{ color: colors.muted }}
      iconColor={colors.muted}
    >
      <NativeTabs.Trigger name="index">
        <Icon sf="house" drawable="ic_menu_view" />
        <Label>Home</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="rounds">
        <Icon sf="list.bullet" drawable="ic_menu_recent_history" />
        <Label>Rounds</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="account">
        <Icon sf="person" drawable="ic_menu_myplaces" />
        <Label>Account</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
