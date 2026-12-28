import React, { useEffect, useState } from "react";
import {
  Pressable,
  View,
  Text,
  AppState,
  BackHandler,
  Alert,
  ScrollView,
} from "react-native";
import { useStyles } from "../shared/styles";
import { Button } from "../shared/Button";
import { RoundSync } from "./RoundSync";
import { useTracking } from "./useTracking";
import { route, record, stop } from "../../activity";
import type { Round } from "../../round";
import { walkYards, type Mark } from "../../shots";
import { RoundHeader } from "./RoundHeader";
import { ShotPanel } from "../shots/ShotPanel";
import { Scoring } from "../scoring/Scoring";
import { Scorecard } from "../scoring/Scorecard";
import { Trail } from "../walking/Trail";

import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useGolf } from "../../GolfProvider";
const trackingTabs = ["GPS & Shots", "Scoring"] as const;

export function Golf({
  scroll,
}: {
  scroll: React.RefObject<ScrollView | null>;
}) {
  const { id: active } = useLocalSearchParams<{ id: string }>();
  const { rounds, sync } = useGolf();
  const { clubs } = sync;
  const round = rounds.list.find((r) => r.id === active);
  const s = useStyles();
  const [tab, selectTab] = useState<(typeof trackingTabs)[number]>("GPS & Shots");
  const [showCard, setShowCard] = useState(false);
  useFocusEffect(
    React.useCallback(() => {
      if (!showCard) return;
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        setShowCard(false);
        return true;
      });
      return () => back.remove();
    }, [showCard]),
  );
  const { gps, reading, steps, stepError, enabled, toggleSteps } = useTracking(round);
  const [message, say] = useState("");
  const [undo, setUndo] = useState<Mark[]>();
  const [busy, setBusy] = useState(false);
  const [walking, setWalking] = useState(false);
  const [time, tick] = useState(Date.now);
  const [walk, setWalk] = useState<ReturnType<typeof route>>([]);
  const id = round?.id;
  useEffect(() => {
    if (round?.finished && walking)
      void pause().catch(() => say("Could not stop walk."));
  }, [round?.finished, walking]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scroll, id, round?.hole, tab, showCard]);
  useEffect(() => {
    if (!id) return;
    const refresh = () => {
      setWalk(route(id));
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
    if (!id || round?.finished) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [id, round?.finished]);
  function persist(next: Round) {
    rounds.save(next);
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
  }
  useEffect(() => {
    return () => {
      void stop().catch(() => {});
    };
  }, []);
  if (!round) return <Redirect href="/rounds" />;
  const manage = (
    <Button
      label={sync.status === "conflict" ? "My Bag · Choose version" : "My Bag"}
      action={() => router.push("/bag")}
    />
  );
  const r = round,
    h = r.hole,
    marks = r.marks[h] ?? [],
    last = marks.at(-1);
  function change(n: number, scoring = false) {
    const move = () => {
      setUndo(undefined);
      setShowCard(false);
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
  const header = (
    <>
      <RoundHeader
        round={r}
        busy={busy}
        enabled={enabled}
        toggleSteps={toggleSteps}
        leave={(remove) =>
          activity(async () => {
            await pause();
            if (remove) rounds.remove(r.id);
            router.dismissTo("/rounds");
          })
        }
      />
      <Text style={s.caption}>{r.course}</Text>
      {steps !== undefined && (
        <Text style={s.caption}>{steps.toLocaleString()} steps{stepError && " · Step tracking unavailable"}</Text>
      )}
      <RoundSync compact sync={rounds} />
    </>
  );
  if (showCard) {
    return (
      <>
        {header}
        <Pressable
          accessibilityRole="link"
          onPress={() => setShowCard(false)}
          style={s.roundLink}
        >
          <Text style={s.roundLinkText}>← Back to tracking</Text>
        </Pressable>
        <Text accessibilityRole="header" style={s.title}>Scorecard</Text>
        <Scorecard r={r} choose={(n) => change(n, true)} />
      </>
    );
  }
  return (
    <>
      {header}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View scorecard, hole ${h}, par ${r.tee.pars[h - 1]}, ${r.tee.yards[h - 1]} yards`}
        onPress={() => setShowCard(true)}
        style={s.roundLink}
      >
        <Text style={s.title}>
          Hole {h} · Par {r.tee.pars[h - 1]} · {r.tee.yards[h - 1]} yd
        </Text>
        <Text style={s.roundLinkText}>Scorecard</Text>
      </Pressable>
      <View style={s.tabs}>
        {trackingTabs.map((t) => (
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
      {tab === "Scoring" ? (
        <Scoring r={r} save={persist} />
      ) : (
        <ShotPanel
          walk={walk}
          r={r}
          gps={gps}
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
      <View style={s.hero}>
        <Text style={s.kicker}>GPS ROUTE</Text>
        {!!walk.length && <Trail points={walk} />}
        <Text style={s.line}>
          {walk.length} GPS points · {(walked / 1760).toFixed(2)} mi
        </Text>
        {!r.finished && (
          <>
            <Text style={s.caption}>
              {walking
                ? "Recording GPS about every 15 seconds, including while locked."
                : "Save a GPS position about every 15 seconds on this phone to recover missed shots."}
            </Text>
            <Button
              disabled={busy}
              label={walking ? "Stop walk" : "Record walk"}
              action={() =>
                activity(async () => {
                  if (walking) return pause();
                  setWalking(await record(r.id));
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
                      persist({ ...r, finished: true });
                      selectTab("GPS & Shots");
                      router.dismissTo("/rounds");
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
