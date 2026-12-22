import { randomUUID } from "expo-crypto";
import { useBag } from "./src/useBag";
import { parseClub, type Club } from "./src/bag";
import { saveRound, readRounds, deleteRound } from "./src/profiles";
import React, { useState, useEffect } from "react";
import {
  Alert,
  TextInput,
  AppState,
  Pressable,
  View,
  ScrollView,
  Text,
  StatusBar,
  StyleSheet,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { Account } from "./src/account";
import courses from "./src/courses.json";
import { db, point, route, record, stop, steps } from "./src/activity";
import { Scoring, Scorecard } from "./src/Scoring";
import {
  startRound,
  setMarks,
  setScore,
  minimum,
  type Round,
} from "./src/round";
import { yards, walkYards, cancelShot, type Mark } from "./src/shots";
import { gpsAccuracy } from "./src/accuracy";

function Button({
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
function describeClub(c: Club) {
  return [
    c.name,
    c.carry === null ? "" : c.carry + " yd",
    c.loft === null ? "" : c.loft + "°",
  ]
    .filter(Boolean)
    .join(" ");
}
function Bag({
  sync,
  close,
}: {
  sync: ReturnType<typeof useBag>;
  close: () => void;
}) {
  const { clubs, update, status, resolve, refresh, remote, setEditing } = sync;
  const [editing, selectClub] = useState<Club>();
  function edit(club?: Club) {
    setEditing(!!club);
    selectClub(club);
  }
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
  function commit(next: Club[]) {
    try {
      update(next);
      edit(undefined);
      show("");
    } catch {
      show("Couldn’t save this bag. Try again.");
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
      {status === "conflict" ? (
        <View style={s.hero}>
          <Text style={s.warn}>Choose which bag to keep on both devices.</Text>
          <Text style={s.caption}>
            Phone · {clubs.map(describeClub).join(", ") || "Empty"}
          </Text>
          <Text style={s.caption}>
            Web · {remote?.map(describeClub).join(", ") || "Empty"}
          </Text>
          <View style={s.row}>
            <Button label="Keep phone bag" action={() => resolve(true)} />
            <Button label="Use web bag" action={() => resolve(false)} />
          </View>
        </View>
      ) : (
        <Text style={s.caption}>
          {status === "saved"
            ? "Synced with your account"
            : status === "syncing"
              ? "Syncing…"
              : "Saved on this phone. Sync will retry."}
        </Text>
      )}
      {status === "offline" && <Button label="Retry sync" action={refresh} />}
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

const date = (id: string) => new Date(Number(id)).toLocaleDateString();
function Trail({ points }: { points: ReturnType<typeof route> }) {
  const [width, measure] = useState(0);
  const origin = points[0];
  const cos = Math.cos((origin.lat * Math.PI) / 180);
  const sample = points.filter(
    (_, i) =>
      i % Math.ceil(points.length / 400) === 0 || i === points.length - 1,
  );
  const xs = sample.map((p) => (p.lng - origin.lng) * cos),
    ys = sample.map((p) => origin.lat - p.lat);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const dx = Math.max(...xs) - left,
    dy = Math.max(...ys) - top;
  const scale = Math.min(
    (width - 24) / Math.max(dx, 0.0001),
    140 / Math.max(dy, 0.0001),
  );
  return (
    <View>
      <View
        accessible
        accessibilityLabel="GPS walking route, north up"
        style={{ height: 164, backgroundColor: "#112d24", borderRadius: 16 }}
        onLayout={(e) => measure(e.nativeEvent.layout.width)}
      >
        {width > 24 &&
          sample.map((p, i) => {
            const end = i === sample.length - 1,
              size = end || i === 0 ? 10 : 4;
            return (
              <View
                key={p.at}
                style={{
                  position: "absolute",
                  left: width / 2 + (xs[i] - left - dx / 2) * scale - size / 2,
                  top: 82 + (ys[i] - top - dy / 2) * scale - size / 2,
                  width: size,
                  height: size,
                  borderRadius: size,
                  backgroundColor: end
                    ? "#7acfff"
                    : i === 0
                      ? "#ffce86"
                      : "#b6eb99",
                }}
              />
            );
          })}
      </View>
      <Text style={s.caption}>North up · Gold start · Blue latest</Text>
    </View>
  );
}
function Golf({
  owner,
  account,
  scroll,
}: {
  owner: string;
  account: React.ReactNode;
  scroll: React.RefObject<ScrollView | null>;
}) {
  const [tab, selectTab] = useState("GPS & Shots");
  const [bag, showBag] = useState(false);
  const sync = useBag(owner, bag);
  const { clubs } = sync;
  const [list, setList] = useState(() => readRounds(db, owner));
  const [round, open] = useState<Round | undefined>(() =>
    list.find((r) => !r.finished),
  );
  const [course, select] = useState(courses[0]);
  const [gps, setGps] = useState(false);
  const [reading, setReading] = useState<Mark>();
  const [message, say] = useState("");
  const [undo, setUndo] = useState<Mark[]>();
  const [busy, setBusy] = useState(false);
  const [walking, setWalking] = useState(false);
  const [motion, setMotion] = useState(false);
  const [time, tick] = useState(Date.now);
  const [walk, setWalk] = useState<ReturnType<typeof route>>([]);
  const [count, setCount] = useState(0);
  const id = round?.id;
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scroll, id, round?.hole, tab, bag]);
  useEffect(() => {
    if (!id) return;
    const refresh = () => {
      setWalk(route(id));
      setCount(steps.count(id));
    };
    refresh();
    const timer = setInterval(refresh, 5000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [id]);
  useEffect(() => {
    if (!gps || !id || round?.finished) return;
    let done = false,
      watch: Location.LocationSubscription | undefined;
    const timer = setInterval(() => tick(Date.now()), 1000);
    async function begin() {
      if (!(await Location.requestForegroundPermissionsAsync()).granted)
        throw Error();
      if (done) return;
      watch = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 1500,
          distanceInterval: 0,
        },
        (p) => {
          if (!done) setReading(point(p));
        },
      );
      if (done) watch.remove();
    }
    begin().catch(() => {
      if (!done) {
        setGps(false);
        say("Check precise location and GPS settings.");
      }
    });
    return () => {
      done = true;
      watch?.remove();
      clearInterval(timer);
      setReading(undefined);
    };
  }, [gps, id, round?.finished]);
  function persist(next: Round) {
    saveRound(db, owner, next);
    open(next);
    setList(readRounds(db, owner));
  }
  async function activity(fn: () => Promise<void>) {
    setBusy(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e instanceof Error ? e.message : "Unable to update tracking.");
    } finally {
      setBusy(false);
    }
  }
  async function pause() {
    await stop();
    setWalking(false);
    setMotion(false);
  }
  useEffect(() => {
    return () => {
      void stop().catch(() => {});
    };
  }, []);
  if (bag) return <Bag sync={sync} close={() => showBag(false)} />;
  const manage = (
    <Button
      label={sync.status === "conflict" ? "My Bag · Choose version" : "My Bag"}
      action={() => showBag(true)}
    />
  );
  if (!round)
    return (
      <>
        {account}
        {manage}
        <Text style={s.kicker}>BERGEN COUNTY / NJ</Text>
        <Text style={s.title}>Play a round</Text>
        {courses.map((c) => (
          <Button
            key={c.id}
            label={c.name}
            primary={c.id === course.id}
            action={() => select(c)}
          />
        ))}
        <Text style={s.caption}>Start from a tee</Text>
        {course.tees.map((t) => (
          <Button
            key={t.color}
            label={
              t.color.toUpperCase() +
              "   ·   " +
              t.yards.reduce((a, b) => a + b, 0) +
              " yd"
            }
            action={() => {
              setUndo(undefined);
              say("");
              persist(startRound(course.name, t));
            }}
          />
        ))}
        <Text style={s.title}>On this phone</Text>
        {!list.length && (
          <Text style={s.caption}>
            Rounds, shots and walks stay on this device.
          </Text>
        )}
        {list.map((r) => (
          <View key={r.id} style={s.row}>
            <Button
              label={
                date(r.id) +
                " · " +
                r.course.split(" ")[0] +
                (r.finished ? " · Review" : " · Resume")
              }
              action={() => {
                setUndo(undefined);
                say("");
                open(r);
              }}
            />
            <Button
              label="Delete"
              action={() =>
                Alert.alert(
                  "Delete local round?",
                  r.course + " including shots and route.",
                  [
                    { text: "Keep" },
                    {
                      text: "Delete",
                      onPress: () => {
                        deleteRound(db, owner, r.id);
                        steps.remove(r.id);
                        setList(readRounds(db, owner));
                      },
                    },
                  ],
                )
              }
            />
          </View>
        ))}
      </>
    );
  const r = round,
    h = r.hole,
    marks = r.marks[h] ?? [],
    last = marks.at(-1);
  const fresh =
    gps && reading && time - Date.parse(reading.at) < 15000
      ? reading
      : undefined;
  const quality = fresh && gpsAccuracy(fresh.accuracyMeters);
  const fix = quality === "Weak" ? undefined : fresh;
  function save(next: Mark[], revert = false) {
    persist(setMarks(r, next));
    setUndo(revert ? undefined : marks);
  }
  function tap(club: Club | null) {
    if (!fix || Date.now() - Date.parse(fix.at) > 15000) {
      say("Wait for a fresh GPS reading.");
      return;
    }
    say("");
    save([
      ...marks,
      { ...fix, club: club ? { name: club.name, id: club.id } : null },
    ]);
  }
  function change(n: number, scoring = false) {
    const move = () => {
      setUndo(undefined);
      if (scoring) selectTab("Scoring");
      else selectTab("GPS & Shots");
      persist({ ...r, hole: n });
    };
    if (n !== h && last?.club && !r.finished)
      Alert.alert(
        "Shot still active",
        "Return to this hole to finish or cancel it.",
        [{ text: "Stay" }, { text: "Switch holes", onPress: move }],
      );
    else move();
  }
  const walked = walkYards(walk);
  return (
    <>
      <View style={s.row}>
        <Button
          label="My rounds"
          disabled={busy}
          action={() =>
            activity(async () => {
              await pause();
              setGps(false);
              selectTab("GPS & Shots");
              open(undefined);
            })
          }
        />
        <Text style={s.caption}>
          {r.tee.color.toUpperCase()} · {date(r.id)}
        </Text>
      </View>
      <Text style={s.caption}>{r.course}</Text>
      <Text style={s.title}>
        Hole {h} · Par {r.tee.pars[h - 1]} · {r.tee.yards[h - 1]} yd
      </Text>
      <View style={s.row}>
        {["GPS & Shots", "Scoring", "Scorecard"].map((t) => (
          <Button
            key={t}
            label={t}
            primary={t === tab}
            action={() => selectTab(t)}
          />
        ))}
      </View>
      {tab === "Scorecard" ? (
        <Scorecard r={r} choose={(n) => change(n, true)} />
      ) : (
        <>
          {tab === "Scoring" ? (
            <Scoring r={r} save={persist} />
          ) : (
            <>
              {!r.finished && (
                <>
                  <View style={s.hero}>
                    <Text style={s.kicker}>
                      {last?.club
                        ? last.club.name + "   /   TRACKING"
                        : "SHOT DISTANCE"}
                    </Text>
                    <Text style={s.meter}>
                      {last?.club && fix ? Math.round(yards(last, fix)) : "—"}
                      <Text style={s.caption}> yd</Text>
                    </Text>
                    <Text style={s.caption}>
                      {fresh
                        ? quality +
                          "  ·  ±" +
                          Math.ceil(fresh.accuracyMeters) +
                          " m"
                        : gps
                          ? "Finding GPS…"
                          : "Location off"}
                    </Text>
                    {quality === "Weak" && (
                      <Text style={s.warn}>
                        Wait for accuracy of 20 m or better.
                      </Text>
                    )}
                    <Button
                      label={gps ? "Stop live GPS" : "Enable GPS"}
                      action={() => {
                        say("");
                        setGps(!gps);
                      }}
                    />
                  </View>
                  <Text style={s.caption}>
                    {last?.club
                      ? "At the ball, tap the next club or finish."
                      : "Tap your club before you swing."}
                  </Text>
                  <View style={s.row}>
                    {clubs.length === 0 && (
                      <Text style={s.caption}>
                        Add a club to start tracking.
                      </Text>
                    )}
                    {clubs.map((c) => (
                      <Button
                        key={c.id}
                        label={c.name}
                        primary={last?.club?.id === c.id}
                        action={() => tap(c)}
                        disabled={!fix}
                      />
                    ))}
                  </View>
                  {manage}
                  <View style={s.row}>
                    <Button
                      label="Undo"
                      disabled={!marks.length && !undo?.length}
                      action={() => save(undo ?? marks.slice(0, -1), true)}
                    />
                    {last?.club && (
                      <>
                        <Button
                          label="Cancel shot"
                          action={() => save(cancelShot(marks))}
                        />
                        <Button
                          primary
                          label="Finish shot"
                          disabled={!fix}
                          action={() => tap(null)}
                        />
                      </>
                    )}
                  </View>
                </>
              )}
              {marks.map((m, i) =>
                m.club && marks[i + 1] ? (
                  <Text style={s.line} key={i}>
                    {m.club.name} · {Math.round(yards(m, marks[i + 1]))} yd
                  </Text>
                ) : null,
              )}
              <View style={s.row}>
                <Text style={s.line}>Score {r.scores[h] ?? "—"}</Text>
                {!r.finished && (
                  <>
                    <Button
                      label="−"
                      disabled={
                        !r.scores[h] ||
                        (r.scores[h] > 1 &&
                          r.scores[h] <= minimum(r.details?.[h])) ||
                        (r.scores[h] === 1 && !!r.details?.[h])
                      }
                      action={() =>
                        persist(setScore(r, (r.scores[h] ?? 0) - 1))
                      }
                    />
                    <Button
                      label="+"
                      disabled={r.scores[h] === 99}
                      action={() =>
                        persist(setScore(r, (r.scores[h] ?? 0) + 1))
                      }
                    />
                  </>
                )}
              </View>
            </>
          )}
          <View style={s.row}>
            <Button
              label="Previous"
              action={() => change(h - 1)}
              disabled={h === 1}
            />
            <Button
              label="Next hole"
              action={() => change(h + 1)}
              disabled={h === r.tee.pars.length}
            />
          </View>
          <Text style={s.caption}>
            {Object.keys(r.scores).length} scored ·{" "}
            {Object.values(r.scores).reduce((a, b) => a + b, 0)} strokes
          </Text>
        </>
      )}
      <View style={s.hero}>
        <Text style={s.kicker}>ROUND ACTIVITY</Text>
        {!!walk.length && <Trail points={walk} />}
        <Text style={s.line}>
          {motion || count ? count + " steps" : "Steps unavailable"} ·{" "}
          {(walked / 1760).toFixed(2)} mi GPS
        </Text>
        {!r.finished && (
          <>
            <Text style={s.caption}>
              {walking
                ? "Recording on this phone, including while locked."
                : "Record your walking route and steps until you stop or leave this round. GPS uses more battery."}
            </Text>
            <Button
              disabled={busy}
              label={walking ? "Stop walk" : "Record walk"}
              action={() =>
                activity(async () => {
                  if (walking) return pause();
                  const enabled = await record(r.id);
                  setWalking(true);
                  setMotion(enabled);
                  if (!enabled)
                    say(
                      "Recording GPS only. Step sensor or permission unavailable.",
                    );
                })
              }
            />
          </>
        )}
      </View>
      {!!message && <Text style={s.warn}>{message}</Text>}
      {!r.finished && (
        <Button
          label="Finish round"
          disabled={busy}
          action={() =>
            Alert.alert(
              "Finish round?",
              "This stops recording and makes the round read-only.",
              [
                { text: "Keep playing" },
                {
                  text: "Finish",
                  onPress: () =>
                    activity(async () => {
                      await pause();
                      setGps(false);
                      persist({ ...r, finished: true });
                      selectTab("GPS & Shots");
                      open(undefined);
                    }),
                },
              ],
            )
          }
        />
      )}
    </>
  );
}
export default function App() {
  const scroll = React.useRef<ScrollView>(null);
  useEffect(() => {
    void stop().catch(() => {});
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#10251e" }}>
        <StatusBar barStyle="light-content" />
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 48 }}
        >
          <Text style={s.kicker}>⚑ JINWOOKIE GOLF</Text>
          <Account
            play={(owner, account) => (
              <Golf
                scroll={scroll}
                key={owner}
                owner={owner}
                account={account}
              />
            )}
          />
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  input: {
    backgroundColor: "#10251e",
    borderRadius: 12,
    color: "#fffdf7",
    fontSize: 18,
    padding: 14,
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  button: {
    backgroundColor: "#30493e",
    borderRadius: 13,
    minHeight: 48,
    minWidth: 56,
    paddingHorizontal: 12,
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: { backgroundColor: "#1c4032", borderRadius: 22, padding: 18, gap: 8 },
  kicker: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#b6eb99",
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: -0.6,
    color: "#fffdf7",
  },
  meter: {
    fontSize: 62,
    fontWeight: "800",
    letterSpacing: -2,
    color: "#fffdf7",
    fontVariant: ["tabular-nums"],
  },
  line: { fontSize: 18, fontWeight: "700", color: "#fffdf7" },
  caption: { fontSize: 15, color: "#c3d7cd" },
  warn: { fontSize: 15, color: "#ffcf87" },
});
