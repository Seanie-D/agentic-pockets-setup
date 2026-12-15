// Setup's two doors on "Who would you like to start with?" (the owner's card, 2026-12-14 7:24 PM CST). The step opens
// on two choices: Just Jarvis, which ends the pick with Jarvis alone, or Pick my team, which shows the picker in
// picker.ts unchanged. The way back returns to the two doors and clears the pick.
import { emptyPick, pickFrom, toggle, view, type Pick, type UltronState } from "./picker.ts";

export const DOORS = {
  jarvis: "Just Jarvis (recommended, unless you already know you have specific use cases)",
  team: "Pick my team",
  later: "You can always add or remove citizens later.",
  back: "Back to the two choices",
  choose: "Choose who to start with",   // the Start button, until a door is chosen
} as const;

export type Door = "none" | "jarvis" | "team";
export interface Doors { door: Door; pick: Pick }

export const openDoors = (): Doors => ({ door: "none", pick: emptyPick() });
export const choose = (door: "jarvis" | "team"): Doors => ({ door, pick: emptyPick() });
export const back = openDoors;   // the way back clears the pick

// A tick reaches the picker only where the picker shows: behind the team door, or in a release with no Jarvis.
export function tick(s: Doors, name: string): Doors {
  return s.door === "jarvis" ? s : { ...s, pick: toggle(s.pick, name) };
}

// The doors as the last Start left them, from the citizens it sent, so a rebuilt screen keeps the pick (setup.tsx's
// seed). None sent was Jarvis alone, by either door, and the Jarvis door starts exactly that.
export function doorsFrom(citizens: readonly string[]): Doors {
  return citizens.length ? { door: "team", pick: pickFrom(citizens) } : choose("jarvis");
}

export interface DoorsView {
  screen: "doors" | "jarvis" | "team";
  later: string | null;      // the add-or-remove-later line, on the two-door screen only
  canGoBack: boolean;
  citizens: string[];        // what the Start step sends; none means Jarvis alone
  ultron: UltronState;
  canStart: boolean;
}

export function doorsView(s: Doors, hasJarvis: boolean): DoorsView {
  // With no Jarvis in the release there is no Jarvis door, so the picker shows at once.
  const screen: DoorsView["screen"] = !hasJarvis ? "team" : s.door === "none" ? "doors" : s.door;
  const v = view(screen === "team" ? s.pick : emptyPick());
  return {
    screen,
    later: screen === "doors" ? DOORS.later : null,
    canGoBack: hasJarvis && screen !== "doors",
    citizens: v.citizens,
    ultron: v.ultron,
    canStart: screen !== "doors" && (v.citizens.length > 0 || hasJarvis),
  };
}
