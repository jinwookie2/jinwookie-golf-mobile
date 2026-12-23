import React, { useEffect, useState } from "react";
import {
  Pressable,
  View,
  Text,
  AppState,
  Alert,
  ScrollView,
} from "react-native";
import { useStyles } from "../shared/styles";
import { Button } from "../shared/Button";
import { useBag } from "../../useBag";
import { useRounds } from "../../sync/useRounds";
import { RoundSync } from "./RoundSync";
import * as Location from "expo-location";
import { useCourses } from "../../sync/useCourses";
import { point, route, record, stop, steps } from "../../activity";
import type { Round } from "../../round";
import { walkYards, type Mark } from "../../shots";
import { date } from "./date";
import { Bag } from "../bag/Bag";
import { RoundList } from "./RoundList";
import { ShotPanel } from "../shots/ShotPanel";
import { Scoring } from "../scoring/Scoring";
import { Scorecard } from "../scoring/Scorecard";
import { Trail } from "../walking/Trail";
export function Golf({
  owner,
  account,
  scroll,
}: {
  owner: string;
  account: React.ReactNode;
  scroll: React.RefObject<ScrollView | null>;
}) {
  const s = useStyles();
  const [tab, selectTab] = useState("GPS & Shots");
  const [bag, showBag] = useState(false);
  const sync = useBag(owner, bag);
  const { clubs } = sync;
  const rounds = useRounds(owner);
  const { list } = rounds;
  const [active, setActive] = useState(() => list.find((r) => !r.finished)?.id);
  const round = list.find((r) => r.id === active);
  const open = (r?: Round) => setActive(r?.id);
  const courses = useCourses();
  const [courseId, select] = useState(courses[0].id);
  const course = courses.find((c) => c.id === courseId) ?? courses[0];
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
    if (round?.finished && walking)
      void pause().catch(() => say("Could not stop walk."));
  }, [round?.finished, walking]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scroll, id, round?.hole, tab, bag]);
  useEffect(() => {
    if (!id) return;
    let revision = 0;
    const refresh = () => {
      const current = ++revision;
      setWalk(route(id));
      void Promise.resolve(steps.count(id)).then((value) => {
        if (current === revision) setCount(value);
      });
    };
    refresh();
    const timer = setInterval(refresh, 5000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      revision++;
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
    rounds.save(next);
    open(next);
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
  if (!round) {
    function enter(r: Round, create = false) {
      setUndo(undefined);
      say("");
      if (create) persist(r);
      else open(r);
    }
    return (
      <>
        {account}
        {manage}
        <RoundSync sync={rounds} />
        <RoundList
          course={course}
          courses={courses}
          select={(c) => select(c.id)}
          list={list}
          start={(r) => enter(r, true)}
          resume={enter}
          remove={rounds.remove}
        />
      </>
    );
  }
  const r = round,
    h = r.hole,
    marks = r.marks[h] ?? [],
    last = marks.at(-1);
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
              rounds.refresh();
            })
          }
        />
        <Text style={s.caption}>
          {r.tee.color.toUpperCase()} · {date(r)}
        </Text>
      </View>
      <Text style={s.caption}>{r.course}</Text>
      <RoundSync compact sync={rounds} />
      <Text style={s.title}>
        Hole {h} · Par {r.tee.pars[h - 1]} · {r.tee.yards[h - 1]} yd
      </Text>
      <View style={s.tabs}>
        {["GPS & Shots", "Scoring", "Scorecard"].map((t) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: t === tab }}
            onPress={() => selectTab(t)}
            style={[s.tab, t === tab && s.activeTab]}
          >
            <Text style={[s.tabLabel, t === tab && s.activeLabel]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {r.finished && tab === "GPS & Shots" && (
        <View style={s.row}>
          {r.tee.pars.map((_, i) => (
            <Button
              key={i}
              primary={h === i + 1}
              label={
                String(i + 1) +
                (r.marks[i + 1]?.some((m, j, ms) => m.club && ms[j + 1])
                  ? " •"
                  : "")
              }
              action={() => change(i + 1)}
            />
          ))}
          <Text style={s.caption}>• Holes with tracked shots</Text>
        </View>
      )}
      {tab === "Scorecard" ? (
        <Scorecard r={r} choose={(n) => change(n, true)} />
      ) : (
        <>
          {tab === "Scoring" ? (
            <Scoring r={r} save={persist} />
          ) : (
            <ShotPanel
              walk={walk}
              r={r}
              gps={gps}
              setGps={setGps}
              reading={reading}
              time={time}
              undo={undo}
              setUndo={setUndo}
              say={say}
              clubs={clubs}
              manage={manage}
              persist={persist}
            />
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
                      rounds.refresh();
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
