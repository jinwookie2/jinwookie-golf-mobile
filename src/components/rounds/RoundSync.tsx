import React from "react";
import { Alert, Text, View } from "react-native";
import { Button } from "../shared/Button";
import { useStyles } from "../shared/styles";
import type { useRounds } from "../../sync/useRounds";
import { summary } from "../../round";
import { decode } from "../../sync/snapshot";
import { date } from "./date";
export function RoundSync({
  sync,
  compact = false,
}: {
  sync: ReturnType<typeof useRounds>;
  compact?: boolean;
}) {
  const s = useStyles();
  const { pending, offline, restored, conflicts } = sync;
  const status = pending
    ? "Syncing rounds…"
    : offline
      ? "Rounds saved on this phone. Sync will retry."
      : conflicts.length
        ? "Choose a version in My rounds."
        : "Rounds synced";
  if (compact)
    return pending || offline || conflicts.length ? (
      <Text style={offline || conflicts.length ? s.warn : s.caption}>
        {status}
      </Text>
    ) : null;
  return (
    <View style={{ gap: 8 }}>
      <View style={s.row}>
        <Text style={s.caption}>{status}</Text>
        <Button
          label={offline ? "Retry sync" : "Sync now"}
          disabled={pending}
          action={sync.refresh}
        />
      </View>
      {restored && (
        <Text style={s.warn}>
          A round changed after you deleted it here. The newer account copy was
          restored.
        </Text>
      )}
      {conflicts.map((conflict) => {
        const r = sync.list.find((item) => item.id === conflict.id);
        if (!r) return null;
        const { cloud } = conflict;
        const phone = cloud ? "Keep phone" : "Upload copy";
        const remote = cloud ? "Use account" : "Remove local copy";
        const describe = (round: typeof r) => {
          const s = summary(round);
          const shots = Object.values(round.marks)
            .flat()
            .filter((mark) => mark.club).length;
          return (
            s.played +
            " holes · " +
            s.strokes +
            " strokes · " +
            shots +
            " shots"
          );
        };
        function confirm(usePhone: boolean) {
          const title = usePhone ? phone : remote;
          const body = cloud
            ? usePhone
              ? "Replace the account scores and shots with this phone’s version. Finished rounds stay finished."
              : "Replace local scores and shots with the account version. Your walk stays on this phone."
            : usePhone
              ? "Save this local copy as a new round in your account."
              : "Delete this phone’s copy, including its walk and steps.";
          Alert.alert(title + "?", body, [
            { text: "Cancel" },
            { text: title, onPress: () => sync.choose(conflict, usePhone) },
          ]);
        }
        return (
          <View key={r.id} style={s.hero}>
            <Text style={s.line}>
              {r.course} · {date(r)}
            </Text>
            <Text style={s.warn}>
              {cloud
                ? "Both copies changed. Choose which scores and shots to keep."
                : "This round was removed from your account."}
            </Text>
            <Text style={s.caption}>Phone · {describe(r)}</Text>
            {cloud && (
              <Text style={s.caption}>Account · {describe(decode(cloud))}</Text>
            )}
            <View style={s.row}>
              <Button
                disabled={pending}
                label={phone}
                action={() => confirm(true)}
              />
              <Button
                disabled={pending}
                label={remote}
                action={() => confirm(false)}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}
