import React, { useState } from "react";
import { View, Text, Alert, Pressable, TextInput } from "react-native";
import { useStyles } from "../shared/styles";
import { Button } from "../shared/Button";
import { randomUUID } from "expo-crypto";
import type { useBag } from "../../useBag";
import { parseClub, type Club } from "../../bag";
export function Bag({
  sync,
  close,
}: {
  sync: ReturnType<typeof useBag>;
  close: () => void;
}) {
  const s = useStyles();
  const { clubs, update } = sync;
  const [editing, edit] = useState<Club>();
  const [name, label] = useState("");
  const [carry, yards] = useState("");
  const [loft, degrees] = useState("");
  const [error, show] = useState("");
  function begin(c: Club) {
    edit(c);
    label(c.name);
    yards(c.carry?.toString() ?? "");
    degrees(c.loft?.toString() ?? "");
    show("");
  }
  async function commit(next: Club[]) {
    if (await update(next)) {
      edit(undefined);
      show("");
    }
  }
  function move(index: number, offset: number) {
    const next = [...clubs];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    commit(next);
  }
  const message = error ? (
    <Text accessibilityRole="alert" style={s.warn}>
      {error}
    </Text>
  ) : null;
  if (editing) {
    const existing = clubs.some((c) => c.id === editing.id);
    function save(id: string) {
      try {
        const club = parseClub(clubs, id, name, carry, loft);
        commit(
          existing
            ? clubs.map((c) => (c.id === id ? club : c))
            : [...clubs, club],
        );
      } catch (e) {
        show((e as Error).message);
      }
    }
    return (
      <View style={s.hero}>
        <Text style={s.title}>{existing ? "Edit club" : "Add club"}</Text>
        <Text style={s.caption}>Club name</Text>
        <TextInput
          accessibilityLabel="Club name"
          style={s.input}
          maxLength={40}
          value={name}
          onChangeText={label}
        />
        <Text style={s.caption}>Carry · yards (optional)</Text>
        <TextInput
          accessibilityLabel="Carry in yards"
          style={s.input}
          keyboardType="number-pad"
          value={carry}
          onChangeText={yards}
        />
        <Text style={s.caption}>Loft · degrees (optional)</Text>
        <TextInput
          accessibilityLabel="Loft in degrees"
          style={s.input}
          keyboardType="decimal-pad"
          value={loft}
          onChangeText={degrees}
        />
        {message}
        <View style={s.row}>
          <Button
            label="Cancel"
            action={() => {
              edit(undefined);
              show("");
            }}
          />
          <Button primary label="Save club" action={() => save(editing.id)} />
        </View>
        {existing && (
          <Button
            label="Remove club"
            action={() =>
              Alert.alert(
                "Remove " + editing.name + "?",
                "Previous shots will keep their club.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Remove",
                    style: "destructive",
                    onPress: () =>
                      commit(clubs.filter((c) => c.id !== editing.id)),
                  },
                ],
              )
            }
          />
        )}
      </View>
    );
  }
  return (
    <>
      <Text style={s.title}>My Bag · {clubs.length}</Text>
      <Text style={s.caption}>
        Tap a club to edit it. Use the arrows to change shot button order.
      </Text>
      <View style={s.row}>
        <Button label="Done" action={close} />
        <Button
          primary
          label="+ Add club"
          action={() =>
            begin({ id: randomUUID(), name: "", carry: null, loft: null })
          }
        />
      </View>
      {message}
      {clubs.map((c, i) => (
        <View key={c.id} style={s.row}>
          <Pressable
            accessibilityRole="button"
            style={{ flex: 1, minHeight: 48, justifyContent: "center" }}
            onPress={() => begin(c)}
          >
            <Text style={s.line}>{c.name}</Text>
            <Text style={s.caption}>
              {[
                c.carry === null ? "" : c.carry + " yd",
                c.loft === null ? "" : c.loft + "°",
              ]
                .filter(Boolean)
                .join(" · ") || "Edit"}
            </Text>
          </Pressable>
          <View style={s.row}>
            <Button
              label="↑"
              hint={"Move " + c.name + " up"}
              disabled={!i}
              action={() => move(i, -1)}
            />
            <Button
              label="↓"
              hint={"Move " + c.name + " down"}
              disabled={i === clubs.length - 1}
              action={() => move(i, 1)}
            />
          </View>
        </View>
      ))}
    </>
  );
}
