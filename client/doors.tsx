// Step 4, "Who would you like to start with?", drawn: one bordered group of two choices with round selectors, the
// picked one tinted, and Pick my team's tick list inside it; then the add-or-remove-later line. The tick boxes are
// drawn shapes. The state and the words are in shared/doors.ts; this file only draws them.
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { DOORS, type Door, type DoorsView } from "../shared/doors";

type S = Record<"p" | "muted" | "title" | "card" | "picked" | "locked" | "tag" | "tagText", object>;
type C = Record<"accent" | "accentForeground" | "border" | "foregroundMuted", string>;

// The accent laid thinly over a picked row or card, whatever form the theme's accent colour takes.
const Tint = ({ c }: { c: C }) => (
  <View pointerEvents="none" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: c.accent, opacity: 0.1 }} />
);

const Radio = ({ c, on }: { c: C; on: boolean }) => (
  <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: on ? c.accent : c.foregroundMuted, alignItems: "center", justifyContent: "center", marginTop: 2 }}>
    {on && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} />}
  </View>
);

const Check = ({ c, on }: { c: C; on: boolean }) => (
  <View style={{ width: 18, height: 18, borderRadius: 4, borderWidth: 2, borderColor: on ? c.accent : c.foregroundMuted, backgroundColor: on ? c.accent : "transparent", alignItems: "center", justifyContent: "center", marginTop: 2 }}>
    {on && <View style={{ width: 5, height: 9, borderRightWidth: 2, borderBottomWidth: 2, borderColor: c.accentForeground, transform: [{ rotate: "45deg" }], marginTop: -2 }} />}
  </View>
);

// One choice of the group: its selector, its title (and tag), its line; the tick list under it when it holds one.
function Choice({ s, c, on, title, tag, line, onPress, children }: { s: S; c: C; on: boolean; title: string; tag?: string; line: string; onPress: () => void; children?: ReactNode }) {
  return (
    <View style={{ padding: 14, gap: 12 }}>
      {on && <Tint c={c} />}
      <Pressable accessibilityRole="radio" aria-checked={on} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }} onPress={onPress}>
        <Radio c={c} on={on} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <Text style={s.title}>{title}</Text>
            {tag && <View style={s.tag}><Text style={s.tagText}>{tag}</Text></View>}
          </View>
          <Text style={s.muted}>{line}</Text>
        </View>
      </Pressable>
      {children && <View style={{ gap: 8, marginLeft: 30 }}>{children}</View>}
    </View>
  );
}

// The step: the group of two choices, or, in a release with no Jarvis, the tick list straight away; then the later
// line. `children` is the tick list (TickCards), shown only where the picker is open.
export function StartWith({ s, c, dv, onChoose, children }: { s: S; c: C; dv: DoorsView; onChoose: (door: Door) => void; children: ReactNode }) {
  const list = <><Text style={s.muted}>{dv.guide}</Text>{children}</>;
  return (
    <>
      {dv.choices ? (
        <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: 10, overflow: "hidden" }}>
          <Choice s={s} c={c} on={dv.door === "jarvis"} title={DOORS.jarvis} tag={DOORS.recommended} line={DOORS.jarvisLine} onPress={() => onChoose("jarvis")} />
          <View style={{ height: 1, backgroundColor: c.border }} />
          <Choice s={s} c={c} on={dv.door === "team"} title={DOORS.team} line={DOORS.teamLine} onPress={() => onChoose("team")}>
            {dv.teamOpen ? list : undefined}
          </Choice>
        </View>
      ) : <View style={{ gap: 8 }}>{list}</View>}
      <Text style={s.muted}>{dv.later}</Text>
    </>
  );
}

// A citizen in the tick list: a drawn tick box, the name, and what the card holds (its hello, its account choice).
// A ticked card's border is a point thicker, so its padding is a point less and its content does not move.
export function TickCard({ s, c, on, locked, title, onPress, children }: { s: S; c: C; on: boolean; locked?: boolean; title: string; onPress: () => void; children?: ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" aria-checked={on} aria-disabled={!!locked} style={[s.card, { overflow: "hidden" }, on && s.picked, on && { padding: 11 }, locked && s.locked]} onPress={onPress}>
      {on && <Tint c={c} />}
      <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
        <Check c={c} on={on} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.title}>{title}</Text>
          {children}
        </View>
      </View>
    </Pressable>
  );
}
