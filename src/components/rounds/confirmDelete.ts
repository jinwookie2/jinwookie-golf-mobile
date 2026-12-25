import { Alert } from "react-native";
import type { Round } from "../../round";

export function confirmDelete(round: Round, remove: () => void) {
  Alert.alert(
    "Delete round everywhere?",
    `This removes your round at ${round.course} from your account and this phone, including any local walk and step data.`,
    [
      { text: "Keep", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: remove },
    ],
  );
}
