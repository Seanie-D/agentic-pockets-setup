// The setup screen (ticket 004 Resolution, steps 2–5): your tools, your invite, who you start with, then your first citizen.
// Plain words, the safe choice first, one step on screen at a time.
import type { PluginScreenProps } from "@getpaseo/plugin/client";
import { useRpc } from "@getpaseo/plugin/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { AccessibilityInfo, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { tutorialReadRpc, claudeSignInRpc, claudeStatusRpc, connectRpc, finishRpc, installRpc, installToolsRpc, firstTurnRpc, profileSignInRpc, profileStatusRpc, status, welcomeDismissRpc, welcomeReadRpc, helpLoopRpc } from "../shared/contracts";
import { DEFAULT_MODE, type Mode } from "../shared/mode";
import { untilDone } from "../shared/job";
import { ModeChoice } from "./mode";
import { CAFE } from "../shared/cafe";
import { BOX_HELP, BOXES, BOXES_TAB, TICKET_HELP, TICKET_LINK, TICKET_LOOP, TICKETS_TAB, type Box } from "../shared/box-help";
import { askedBox } from "../shared/help-tab";
import { LeftAlone, Welcome } from "./welcome";
import { askToPoint } from "../shared/pointer";
import { TutorialView } from "./tutorial";
import { WhatToAskView } from "./what-to-ask";
import { askedTab, askTab, onTabAsked, type HelpTab } from "../shared/help-tab";
import { PACKS } from "../shared/picker";
import { DOORS, back, choose, doorsFrom, doorsView, openDoors, tick, type Doors } from "../shared/doors";
import { openExternal } from "./web";
import { HELP } from "../shared/help-links";
import { Hello } from "./hello";
import { HouseStatus } from "./house-status";

const NAMES: Record<string, string> = { MissMinutes: "Miss Minutes" };
const label = (n: string) => NAMES[n] ?? n;
// The Jev field's line (the Jev switch, ticket 03): what Jev is, and that the key is the owner's and billed to them.
const JEV_LINE = "Jev (optional): the spinal cord of your citizens' brains. The thinking model decides; Jev takes the quick reflexes, like yes/no picks, and brings up memories. It needs your own TypeSafe key, and TypeSafe bills you for it. Paste your key here, or leave this empty.";
const ULTRON_LINE = "The Orchestrator, a catch-all agent that can coordinate efforts to your other Pocket Citizens or be your funnel for everything. One-size-fits-all, a more dialed-in Claude type experience that remembers who you are and what you need.";

// The Life map, from the setup screen (the owner on TH5, 2026-10-15: "Agentic Pockets Setup also needs a Life Map button
// on the header too"). Paseo lets a plugin open only its own pages, so the house plugin, in the same app, leaves its
// open on globalThis (its client/life-map-button.tsx). Shown only while that is there: a house without it shows nothing.
const BRIDGE = "__agenticPocketsOpenLifeMap";
function LifeMapLink({ s }: { s: { quiet: object; quietText: object } }) {
  const find = () => (globalThis as Record<string, unknown>)[BRIDGE] as (() => void) | undefined;
  const [open, setOpen] = useState(() => find());
  useEffect(() => { if (open) return; const t = setInterval(() => { const f = find(); if (f) { setOpen(() => f); clearInterval(t); } }, 2_000); return () => clearInterval(t); }, [open]);
  if (!open) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Open the Life map" onPress={() => open()} style={[s.quiet, { alignSelf: "flex-start" }]}>
      <Text style={s.quietText}>← Life map</Text>
    </Pressable>
  );
}

export function SetupScreen({ theme, layout, navigation }: PluginScreenProps) {
  const c = theme.colors;
  const s = useMemo(() => ({
    screen: { flex: 1, backgroundColor: c.surface0 },
    body: { padding: layout.compact ? 16 : 28, gap: 14, maxWidth: 680 },
    h1: { color: c.foreground, fontSize: layout.compact ? 22 : 26, fontWeight: "600" as const },
    h2: { color: c.foreground, fontSize: 17, fontWeight: "600" as const, marginTop: 8 },
    p: { color: c.foreground, fontSize: 15, lineHeight: 22 },
    muted: { color: c.foregroundMuted, fontSize: 14, lineHeight: 20 },
    card: { borderWidth: 1, borderColor: c.border, borderRadius: 10, padding: 12, gap: 6 },
    picked: { borderColor: c.accent, borderWidth: 2 },
    locked: { opacity: 0.6 },
    row: { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, flexWrap: "wrap" as const },
    button: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, backgroundColor: c.accent, alignSelf: "flex-start" as const },
    buttonText: { color: c.accentForeground, fontSize: 15, fontWeight: "600" as const },
    quiet: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: c.border },
    quietText: { color: c.foreground, fontSize: 14 },
    input: { borderWidth: 1, borderColor: c.border, borderRadius: 8, padding: 12, color: c.foreground, fontSize: 16 },
    bad: { color: c.statusDanger ?? c.foreground, fontSize: 14 },
    good: { color: c.statusSuccess ?? c.foreground, fontSize: 14 },
  }), [c, layout.compact]);

  const readStatus = useRpc(status);
  // Asked again every 3 s while the server is making the house, so a screen rebuilt mid-install follows it to the end.
  const st = useQuery({ queryKey: ["setup.status"], queryFn: () => readStatus({}), refetchOnMount: "always", refetchInterval: (q) => (q.state.data?.installing ? 3_000 : false) });
  // A long step answers "still working" and is asked again until it is done (shared/job.ts): one press, one run.
  const doTools = useMutation({ mutationFn: untilDone(useRpc(installToolsRpc)), onSuccess: () => st.refetch() });
  const doConnect = useMutation({ mutationFn: untilDone(useRpc(connectRpc)), onSuccess: () => st.refetch() });
  const doInstall = useMutation({ mutationFn: untilDone(useRpc(installRpc)), onSuccess: () => st.refetch() });
  const doFinish = useMutation({ mutationFn: useRpc(finishRpc), onSuccess: () => st.refetch() });
  const [code, setCode] = useState("");
  const [jevKey, setJevKey] = useState("");   // the owner's TypeSafe key: optional, never shown (the Jev switch, ticket 03)
  const [userName, setUserName] = useState("");
  const [doors, setDoors] = useState<Doors>(openDoors());   // the two doors, then the picker (shared/doors.ts)
  const [accounts, setAccounts] = useState<Record<string, string>>({});
  const [extrasOff, setExtrasOff] = useState<string[]>([]);
  const [cafe, setCafe] = useState(false);   // the Paseo Cafe: offered, default off (ticket 009)
  // The form starts from the house's own mode (a screen reopened before Finish), until the user picks.
  const [modePick, setMode] = useState<Mode | null>(null);
  // The clean profile (ticket 004): offered only when the user has Claude hooks of their own; default no.
  const [cleanProfile, setCleanProfile] = useState(false);
  const readProfile = useRpc(profileStatusRpc);
  const profile = useQuery({ queryKey: ["setup.profile.status"], queryFn: () => readProfile({}), enabled: cleanProfile,
    refetchInterval: (q) => (q.state.data?.signedIn ? false : 3_000) });
  const signIn = useMutation({ mutationFn: useRpc(profileSignInRpc) });
  // The user's own Claude, signed in right after the tools (Sean, from Friday's Mac walk, 2026-10-13); asked every 3 s.
  const readClaude = useRpc(claudeStatusRpc);
  const claude = useQuery({ queryKey: ["setup.claude.status"], queryFn: () => readClaude({}), enabled: !!st.data?.tools.every((t) => t.state === "ok"),
    refetchInterval: (q) => (q.state.data?.signedIn ? false : 3_000) });
  const claudeSignIn = useMutation({ mutationFn: useRpc(claudeSignInRpc) });
  const claudeIn = claude.data?.signedIn === true;
  const needsSignIn = cleanProfile ? profile.data?.signedIn !== true : claude.data?.signedIn !== true;
  // A rebuilt screen starts empty (a desk opens beside it), so the last Start's form comes back from the server, once,
  // from the first status the screen reads; a later read never overwrites the user's edits (Sean, re-walk 3,
  // 2026-10-14 09:14 CDT: "keep the citizens that were toggled previously still checked").
  const [seeded, setSeeded] = useState(false);
  useEffect(() => {
    if (seeded || !st.data || !st.isFetchedAfterMount) return;   // not a cached read from before the screen was rebuilt
    const f = st.data.started?.form;
    if (f) { setUserName(f.userName); setDoors(doorsFrom(f.citizens)); setAccounts(f.accounts); setExtrasOff(f.extrasOff); setCleanProfile(f.cleanProfile); setMode(f.mode); setCafe(f.cafe); }
    setSeeded(true);
  }, [seeded, st.data, st.isFetchedAfterMount]);

  // The welcome comes first on a computer that has not seen it (ticket 009); either button marks it seen for good.
  const readWelcome = useRpc(welcomeReadRpc);
  const welcome = useQuery({ queryKey: ["setup.welcome.read"], queryFn: () => readWelcome({}) });
  const dismiss = useMutation({ mutationFn: useRpc(welcomeDismissRpc), onSuccess: () => welcome.refetch() });
  const [left, setLeft] = useState(false);
  if (left) return <LeftAlone s={s} />;
  if (welcome.data?.seen === false) return <Welcome s={s} onGo={() => dismiss.mutate({})} onLeave={() => { setLeft(true); askToPoint(); dismiss.mutate({}); }} />;

  const d = st.data;
  // Until the fresh read has seeded the form, nothing can be edited that the seed would overwrite.
  if (!d || !seeded) return <View style={s.screen}><View style={s.body}><Text style={s.muted}>{st.isError ? `Setup could not read this computer: ${String(st.error)}` : "Looking at this computer…"}</Text></View></View>;
  const mode: Mode = modePick ?? d.mode ?? DEFAULT_MODE;
  const offered = d.packs.filter((p) => (PACKS as readonly string[]).includes(p.name));
  const ultronPack = d.packs.find((p) => p.name === "Ultron");
  const jarvisPack = d.packs.find((p) => p.name === "Jarvis");
  // No pick starts a house of Jarvis alone (Sean, 2026-10-14), when the release has him; Start waits for a door.
  const dv = doorsView(doors, !!jarvisPack);
  const canStart = dv.canStart;
  const accountOf = (n: string) => accounts[n] ?? d.accounts[0] ?? "claude";
  const toolsOk = d.tools.every((t) => t.state === "ok");
  // What this Start made, or, on a rebuilt screen, what the last one made (kept by the server until Finish).
  const made = doInstall.data?.ok === true ? doInstall.data : d.started?.result?.ok === true ? d.started.result : null;
  const installed = made !== null;

  // The owner's 15:51 walk, 2026-10-13: start and finish are whole screens. While the house is made, a loading screen
  // with nothing to change; then "You're good to go!" with Finish setup; then the tutorial on a screen of its own, with
  // no setup step above it ("It needs to be an entirely new screen, no way to tweak the setup things").
  if (doInstall.isPending || d.installing) return (
    <View style={s.screen}><View style={s.body}>
      <Text style={s.h1}>Setting up your house…</Text>
      <Text style={s.p}>This can take a few minutes. Keep this screen open; there is nothing to press.</Text>
    </View></View>
  );
  // The tutorial in the middle, with room for its two columns (the owner's Mac re-walk, 16:43: "not centred, sticks to
  // the left, and scrolls very far"; a 680-wide body squeezed the page card into a tall strip).
  if (d.setupDone) return (
    <ScrollView style={s.screen}><View style={[s.body, { alignSelf: "center", width: "100%", maxWidth: 1040 }]}>
      <LifeMapLink s={s} />
      <HelpTabs s={s} theme={theme} compact={layout.compact} navigation={navigation} />
      <HouseStatus s={s} navigation={navigation} />
    </View></ScrollView>
  );
  if (installed) return (
    <ScrollView style={s.screen}><View style={s.body}>
      <Text style={s.h1}>You're good to go!</Text>
      {made?.steps.map((x) => <Text key={x} style={s.muted}>✓ {x}</Text>)}
      <FirstTurnLine s={s} citizen={label(made?.firstDesk?.citizen ?? "")} agentId={made?.firstDesk?.agentId ?? null} />
      <Pressable accessibilityRole="button" style={[s.button, doFinish.isPending && s.locked]} disabled={doFinish.isPending} onPress={() => doFinish.mutate({})}><Text style={s.buttonText}>Finish setup</Text></Pressable>
      {doFinish.isError && <Text style={s.bad}>{String(doFinish.error)}</Text>}
    </View></ScrollView>
  );

  return (
    <ScrollView style={s.screen}><View style={s.body}>
      <Text style={s.h1}>Set up your Agentic Pockets</Text>
      <Text style={s.muted}>A few steps. Nothing on this computer is deleted, and anything you add can be removed again later.</Text>

      <Text style={s.h2}>1. Your tools</Text>
      {d.tools.map((t) => (
        <View key={t.name} style={s.row}>
          <Text style={t.state === "ok" ? s.good : s.bad}>{t.state === "ok" ? "Ready" : t.state === "old" ? "Too old" : "Missing"}</Text>
          <Text style={s.p}>{t.name}{t.have ? ` ${t.have}` : ""}</Text>
          <Text style={s.muted}>{t.state === "ok" ? t.why : `needs ${t.need} or newer: ${t.why}`}</Text>
          {t.state !== "ok" && doTools.data && <Pressable accessibilityRole="link" style={s.quiet} onPress={() => openExternal(HELP[t.name] ?? "https://paseo.sh")}><Text style={s.quietText}>How to get it</Text></Pressable>}
        </View>
      ))}
      {/* A failed install's message goes once Check again reads that tool ready (Nick's setup, 2026-10-14); a success note stays. */}
      {doTools.data?.tools.filter((t) => t.message && !(t.action === "not done" && d.tools.find((x) => x.name === t.name)?.state === "ok")).map((t) => <Text key={`m-${t.name}`} style={s.bad}>{t.name}: {t.message}</Text>)}
      {doTools.isError && <Text style={s.bad}>{String(doTools.error)}</Text>}
      {doTools.data?.failed && <Text style={s.bad}>{doTools.data.failed}</Text>}
      {!toolsOk && <View style={s.row}>
        <Pressable accessibilityRole="button" style={[s.button, doTools.isPending && s.locked]} disabled={doTools.isPending} onPress={() => doTools.mutate({})}>
          <Text style={s.buttonText}>{doTools.isPending ? "Installing… this can take a few minutes" : "Install or update"}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={s.quiet} onPress={() => st.refetch()}><Text style={s.quietText}>Check again</Text></Pressable>
      </View>}
      {!toolsOk && !doTools.data && <Text style={s.muted}>Tools you already have stay as they are. An old one is updated, a missing one is installed. Your other projects are not touched.</Text>}
      {toolsOk && (claudeIn ? <Text style={s.good}>Signed in to Claude.</Text> : (
        <View style={{ gap: 8 }}>
          <Text style={s.p}>Now sign in to Claude. Your citizens run on Claude Code, and it needs your Claude account.</Text>
          <Pressable accessibilityRole="button" style={[s.button, claudeSignIn.isPending && s.locked]} disabled={claudeSignIn.isPending} onPress={() => claudeSignIn.mutate({})}>
            <Text style={s.buttonText}>Sign in to Claude</Text>
          </Pressable>
          {claudeSignIn.data && <Text style={claudeSignIn.data.started ? s.muted : s.bad}>{claudeSignIn.data.message}</Text>}
          {claudeSignIn.isError && <Text style={s.bad}>{String(claudeSignIn.error)}</Text>}
          <Text style={s.muted}>This screen sees the sign-in by itself, a few seconds after your browser says you are signed in.</Text>
        </View>
      ))}

      <Text style={s.h2}>2. Your invite</Text>
      {d.connected ? <Text style={s.good}>Your house is connected.</Text> : (
        <View style={{ gap: 8 }}>
          <Text style={s.muted}>Paste the code from your invite page.</Text>
          <TextInput accessibilityLabel="Invite code" style={s.input} value={code} onChangeText={setCode} autoCapitalize="none" autoCorrect={false} placeholder="Invite code" placeholderTextColor={c.foregroundMuted} />
          <Text style={s.muted}>{JEV_LINE}</Text>
          <TextInput accessibilityLabel="TypeSafe key for Jev (optional)" style={s.input} value={jevKey} onChangeText={setJevKey} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="TypeSafe key (optional)" placeholderTextColor={c.foregroundMuted} />
          <Pressable accessibilityRole="button" style={[s.button, (!toolsOk || !claudeIn || code.trim().length < 8 || doConnect.isPending) && s.locked]} disabled={!toolsOk || !claudeIn || code.trim().length < 8 || doConnect.isPending} onPress={() => doConnect.mutate({ code: code.trim(), jevKey: jevKey.trim() })}>
            <Text style={s.buttonText}>{doConnect.isPending ? "Connecting…" : "Connect my house"}</Text>
          </Pressable>
          {!toolsOk ? <Text style={s.muted}>First get the tools above, then connect.</Text> : !claudeIn && <Text style={s.muted}>First sign in to Claude above, then connect.</Text>}
          {doConnect.data && !doConnect.data.ok && <Text style={s.bad}>{doConnect.data.message}</Text>}
          {/* A key that failed its test: the owner fixes it above, or goes on with the version without Jev. */}
          {doConnect.data?.jev && !doConnect.isPending && <Pressable accessibilityRole="button" style={[s.quiet, { alignSelf: "flex-start" }]} onPress={() => { setJevKey(""); doConnect.mutate({ code: code.trim(), jevKey: "" }); }}>
            <Text style={s.quietText}>Go on without Jev</Text>
          </Pressable>}
          {doConnect.isError && <Text style={s.bad}>{String(doConnect.error)}</Text>}
        </View>
      )}

      {d.connected && !installed && <>
        <Text style={s.h2}>3. Your name</Text>
        <Text style={s.muted}>Your citizens call you by this name, and the house rules use it.</Text>
        <TextInput accessibilityLabel="Your name" style={s.input} value={userName} onChangeText={setUserName} autoCorrect={false} placeholder="Your first name" placeholderTextColor={c.foregroundMuted} />

        <Text style={s.h2}>4. Who would you like to start with?</Text>
        {/* Two doors first (the owner's card, 2026-12-14): Just Jarvis ends the pick; Pick my team shows the picker. */}
        {dv.screen === "doors" && <>
          <Pressable accessibilityRole="button" style={s.card} onPress={() => setDoors(choose("jarvis"))}>
            <Text style={s.p}>{DOORS.jarvis}</Text>
            {jarvisPack && <Hello s={s} md={jarvisPack.hello} fallback="The house manager. He keeps your house in order." />}
          </Pressable>
          <Pressable accessibilityRole="button" style={s.card} onPress={() => setDoors(choose("team"))}>
            <Text style={s.p}>{DOORS.team}</Text>
          </Pressable>
          <Text style={s.muted}>{dv.later}</Text>
        </>}
        {dv.screen === "team" && <>
        <Text style={s.muted}>Tick one to start simple, or none to start with Jarvis alone. You can add more at any time.</Text>
        {offered.map((p) => {
          const on = doors.pick.packs.includes(p.name);
          return (
            <Pressable key={p.name} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={[s.card, on && s.picked]} onPress={() => setDoors(tick(doors, p.name))}>
              <Text style={s.p}>{on ? "☑" : "☐"}  {label(p.name)}</Text>
              <Hello s={s} md={p.hello} fallback="A hello page is coming soon." />
              {on && d.accounts.length > 1 && (
                <View style={s.row}>{d.accounts.map((a) => (
                  <Pressable key={a} accessibilityRole="radio" accessibilityState={{ selected: accountOf(p.name) === a }} style={[s.quiet, accountOf(p.name) === a && s.picked]} onPress={() => setAccounts({ ...accounts, [p.name]: a })}>
                    <Text style={s.quietText}>{a}</Text>
                  </Pressable>))}</View>
              )}
            </Pressable>
          );
        })}
        {ultronPack && (
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: dv.ultron !== "free-off", disabled: dv.ultron === "locked-on" }} style={[s.card, dv.ultron !== "free-off" && s.picked, dv.ultron === "locked-on" && s.locked]} onPress={() => setDoors(tick(doors, "Ultron"))}>
            <Text style={s.p}>{dv.ultron !== "free-off" ? "☑" : "☐"}  Ultron{dv.ultron === "locked-on" ? " (comes with two or more)" : ""}</Text>
            <Hello s={s} md={ultronPack.hello} fallback={ULTRON_LINE} />
          </Pressable>
        )}
        </>}
        {/* Jarvis is placed in every house (ticket 004: "At setup, always"), so he shows ticked and cannot be unticked. */}
        {jarvisPack && dv.screen !== "doors" && (
          <View accessibilityRole="checkbox" accessibilityState={{ checked: true, disabled: true }} style={[s.card, s.picked, s.locked]}>
            <Text style={s.p}>☑  Jarvis (comes with every house; not counted toward Ultron's two)</Text>
            <Hello s={s} md={jarvisPack.hello} fallback="The house manager. He keeps your house in order." />
          </View>
        )}
        {dv.canGoBack && (
          <Pressable accessibilityRole="button" style={[s.quiet, { alignSelf: "flex-start" }]} onPress={() => setDoors(back(doors))}>
            <Text style={s.quietText}>{DOORS.back}</Text>
          </Pressable>
        )}

        <Text style={s.h2}>5. How your citizens run</Text>
        <Text style={s.muted}>You can change this after setup. Once your first citizen is up, you can ask it about this choice.</Text>
        <ModeChoice s={s} mode={mode} onPick={setMode} askable={false} />

        {d.extras.length > 0 && <>
          <Text style={s.h2}>6. Extras already on this computer</Text>
          <Text style={s.muted}>These extras reach every project on this computer, your new house too. Untick one to switch it off for your house only. Nothing is deleted, and your other projects keep them.</Text>
          {d.extras.map((e) => {
            const off = extrasOff.includes(e.id);
            return (
              <View key={e.id} style={s.row}>
                <Text style={s.p}>{e.kind}: {e.name}</Text>
                {e.switchable ? (
                  // A checkbox whose two states read plainly, as the Claude-profile choice (the owner's 16:43 re-walk).
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !off }} style={[s.card, !off && s.picked]} onPress={() => setExtrasOff(off ? extrasOff.filter((x) => x !== e.id) : [...extrasOff, e.id])}>
                    <Text style={s.p}>{off ? "☐" : "☑"}  Use in my house</Text>
                  </Pressable>
                ) : <Text style={s.muted}>{e.kind === "paseo" ? "Set in Paseo for every project" : "Cannot be switched off for one project"}</Text>}
              </View>
            );
          })}
        </>}

        {d.extras.some((e) => e.kind === "hook") && <>
          <Text style={s.p}>You have Claude hooks of your own. A hook runs in every project, and it cannot be switched off for one. Your house can use its own Claude profile, without your hooks. You sign in to Claude once more for it.</Text>
          <View style={s.row}>
            {/* A checkbox whose two states read plainly (the owner's 15:51 walk: "it's not clear which state means what"). */}
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: cleanProfile }} style={[s.card, cleanProfile && s.picked]} onPress={() => setCleanProfile(!cleanProfile)}>
              <Text style={s.p}>{cleanProfile ? "☑" : "☐"}  Give my house its own Claude profile, without my hooks</Text>
            </Pressable>
          </View>
          {cleanProfile && (profile.data?.signedIn
            ? <Text style={s.good}>Signed in. Your house uses its own Claude profile.</Text>
            : <>
              <Pressable accessibilityRole="button" style={[s.quiet, { alignSelf: "flex-start" }]} disabled={signIn.isPending} onPress={() => signIn.mutate({})}><Text style={s.quietText}>Sign in to Claude for your house</Text></Pressable>
              {signIn.data && <Text style={signIn.data.started ? s.muted : s.bad}>{signIn.data.message}</Text>}
              {signIn.isError && <Text style={s.bad}>{String(signIn.error)}</Text>}
            </>)}
        </>}

        {!d.cafe && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: cafe }} style={[s.card, cafe && s.picked]} onPress={() => setCafe(!cafe)}>
          <Text style={s.p}>{cafe ? "☑" : "☐"}  {CAFE.offer}</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" style={[s.button, (!canStart || !userName.trim() || doInstall.isPending || needsSignIn) && s.locked]} disabled={!canStart || !userName.trim() || doInstall.isPending || needsSignIn}
          onPress={() => doInstall.mutate({ userName: userName.trim(), citizens: dv.citizens, accounts: Object.fromEntries((dv.citizens.length ? dv.citizens : ["Jarvis"]).map((n) => [n, accountOf(n)])), extrasOff, cleanProfile, mode, cafe: cafe && !d.cafe })}>
          <Text style={s.buttonText}>{doInstall.isPending ? "Setting up…" : dv.screen === "doors" ? "Choose who to start with" : dv.citizens.length ? `Start with ${[...dv.citizens, ...(jarvisPack && !dv.citizens.includes("Jarvis") ? ["Jarvis"] : [])].map(label).join(", ")}` : jarvisPack ? "Start with Jarvis" : "Pick someone to start with"}</Text>
        </Pressable>
        {doInstall.data && !doInstall.data.ok && <Text style={s.bad}>{doInstall.data.message}</Text>}
        {doInstall.isError && <Text style={s.bad}>Setup stopped: {String(doInstall.error)}. Press the button again to go on.</Text>}
      </>}

    </View></ScrollView>
  );
}

// The first desk's first message, as Paseo's record of it shows (Sean, re-walk 3, 2026-10-14 09:14 CDT: the page said
// hello when the first turn had failed). Asked every 3 s until it is done or failed. The mode choice is not offered
// here: it was on its own step already (Sean, the same walk: "should not have the selector … again").
function FirstTurnLine({ s, citizen, agentId }: { s: { p: object; bad: object }; citizen: string; agentId: string | null }) {
  const read = useRpc(firstTurnRpc);
  const t = useQuery({ queryKey: ["setup.firstTurn", agentId], queryFn: () => read({ agentId: agentId! }), enabled: !!agentId,
    // Every 3 s while it starts, for about two minutes; every 10 s after a failure, so a retry that works shows here.
    refetchInterval: (q) => (q.state.data?.state === "done" ? false : q.state.data?.state === "failed" ? 10_000 : q.state.dataUpdateCount < 40 ? 3_000 : false) });
  const where = "Open it from the sidebar on the left.";
  if (t.data?.state === "failed") return <>
    <Text style={s.bad}>{citizen}'s first message failed: {t.data.message}</Text>
    <Text style={s.p}>Open {citizen} from the sidebar on the left and send any message to try again.</Text>
  </>;
  if (t.data?.state === "done") return <Text style={s.p}>{citizen} has answered in their workspace. {where}</Text>;
  return <Text style={s.p}>{citizen} is starting in their workspace. {where}</Text>;
}

// The Help screen's two tabs (the owner's card, 2026-11-23 3:02 PM CST: "draw it as a Help tab"): the tutorial (named Help
// once it is complete) and "What to ask", shown from the first day, since a new user needs the ideas most in the first weeks.
function HelpTabs({ s, theme, compact, navigation }: { s: any; theme: PluginScreenProps["theme"]; compact: boolean; navigation?: PluginScreenProps["navigation"] }) {
  const readTut = useRpc(tutorialReadRpc);
  const t = useQuery({ queryKey: ["setup.tutorial.read"], queryFn: () => readTut({}), refetchInterval: 30_000 });
  const [tab, setTab] = useState<HelpTab>(() => askedTab() ?? "tutorial");
  useEffect(() => onTabAsked(setTab), []);
  const c = theme.colors;
  const one = (id: HelpTab, label: string) => (
    <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: tab === id }} onPress={() => setTab(id)}
      style={{ paddingVertical: 8, paddingHorizontal: 4, borderBottomWidth: 2, borderBottomColor: tab === id ? c.accent : "transparent" }}>
      <Text style={{ fontSize: 15, fontWeight: tab === id ? "600" : "400", color: tab === id ? c.foreground : c.foregroundMuted }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 14 }}>
      <View accessibilityRole="tablist" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 22, borderBottomWidth: 1, borderBottomColor: c.border }}>
        {one("tutorial", t.data?.complete ? "Help" : "Tutorial")}{one("ask", "What to ask")}{one("tickets", TICKETS_TAB)}{one("boxes", BOXES_TAB)}
      </View>
      {tab === "tutorial" ? <TutorialView s={s} theme={theme} compact={compact} navigation={navigation} /> : tab === "ask" ? <WhatToAskView s={s} theme={theme} navigation={navigation} /> : tab === "tickets" ? <TicketsView s={s} /> : <BoxesView s={s} theme={theme} />}
    </View>
  );
}

// What a ticket is (Help's Tickets page, release 1.19): a page of its own, each box's topic links here. The
// tutorial's looping explainer will sit at its top (tasks/open/2026-11-26-a-tutorial-that-shows-the-three-courts.md).
function TicketsView({ s }: { s: any }) {
  const read = useRpc(helpLoopRpc);
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((still) =>
      read({ still }).then((r) => { if (live) setUri(r.uri); }).catch(() => undefined));
    return () => { live = false; };
  }, [read]);
  return (
    <View accessibilityLabel="What is a ticket" style={{ gap: 10 }}>
      {uri ? <Image source={{ uri }} accessibilityLabel={TICKET_LOOP.alt} style={{ width: "100%", maxWidth: 360, aspectRatio: TICKET_LOOP.aspect, borderRadius: 10 }} resizeMode="contain" /> : null}
      <Text style={s.p}>{TICKET_HELP.intro}</Text>
      {BOXES.map((b) => <Text key={b} style={s.p}>{"\u2022 "}{TICKET_HELP.boxes[b]}</Text>)}
      <Text style={s.p}>{TICKET_HELP.tail}</Text>
    </View>
  );
}

// The three boxes under each chat, one topic each (shared/box-help.ts); opened at the box Beautiful Pockets asked for.
function BoxesView({ s, theme }: { s: any; theme: PluginScreenProps["theme"] }) {
  const [on, setOn] = useState<Box | null>(() => askedBox());
  useEffect(() => onTabAsked((t) => { if (t === "boxes") { const b = askedBox(); if (b) setOn(b); } }), []);
  const c = theme.colors;
  return (
    <View style={{ gap: 10 }}>
      <Text style={s.muted}>Under the newest reply in each chat sit three boxes. Each thing shows in one box only.</Text>
      {BOXES.map((b) => (
        <View key={b} accessibilityLabel={`${BOX_HELP[b].name} help`} style={[s.card, on === b ? { borderColor: c.accent, borderWidth: 2 } : null]}>
          <Text style={[s.h2, { marginTop: 0 }]}>{BOX_HELP[b].name}</Text>
          <Pressable accessibilityRole="link" onPress={() => askTab("tickets")} hitSlop={6}>
            <Text style={[s.muted, { color: c.accent }]}>{TICKET_LINK}</Text>
          </Pressable>
          <Text style={s.p}>{BOX_HELP[b].holds}</Text>
          <Text style={s.muted}>{BOX_HELP[b].how}</Text>
        </View>
      ))}
    </View>
  );
}
