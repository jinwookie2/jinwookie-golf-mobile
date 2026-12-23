import React from "react";
import { ScrollView } from "react-native";
import { Golf } from "../../../components/rounds/Golf";
import { Screen } from "../../../Screen";
export default function RoundPage() {
  const scroll = React.useRef<ScrollView>(null);
  return (
    <Screen scroll={scroll}>
      <Golf scroll={scroll} />
    </Screen>
  );
}
