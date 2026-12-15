// The two doors on "Who would you like to start with?", and the quiet way back to them. The state and the words are
// in shared/doors.ts; this file only draws them.
import { Pressable, Text } from "react-native";
import { DOORS, type DoorsView } from "../shared/doors";

type S = Record<"card" | "p" | "muted" | "quiet" | "quietText", object>;

export function TwoDoors({ s, dv, onChoose }: { s: S; dv: DoorsView; onChoose: (door: "jarvis" | "team") => void }) {
  if (dv.screen !== "doors") return null;
  return (
    <>
      <Pressable accessibilityRole="button" style={s.card} onPress={() => onChoose("jarvis")}>
        <Text style={s.p}>{DOORS.jarvis}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={s.card} onPress={() => onChoose("team")}>
        <Text style={s.p}>{DOORS.team}</Text>
      </Pressable>
      <Text style={s.muted}>{dv.later}</Text>
    </>
  );
}

export function BackToDoors({ s, dv, onBack }: { s: S; dv: DoorsView; onBack: () => void }) {
  if (!dv.canGoBack) return null;
  return (
    <Pressable accessibilityRole="button" style={[s.quiet, { alignSelf: "flex-start" }]} onPress={onBack}>
      <Text style={s.quietText}>{DOORS.back}</Text>
    </Pressable>
  );
}
