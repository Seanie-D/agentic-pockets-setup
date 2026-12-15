// Setup's step 4, "Who would you like to start with?": one stacked group of two choices (the owner's pick of option C,
// 2026-12-14). Just Jarvis is chosen when the page opens and starts the house with Jarvis alone; Pick my team opens the
// picker in picker.ts, unchanged, inside it. Tapping the other choice is the way back, and moving to Just Jarvis clears
// the team's ticks. The last button always reads as setting up the house.
import { emptyPick, pickFrom, toggle, view, type Pick, type UltronState } from "./picker.ts";

export const DOORS = {
  jarvis: "Just Jarvis",
  recommended: "Recommended",
  jarvisLine: "Unless you already know you have specific use cases.",
  team: "Pick my team",
  teamLine: "For when you already know the jobs.",
  guide: "Tick the citizens you want. Jarvis comes with every house. With two or more, Ultron joins to lead them.",
  guideNoJarvis: "Tick the citizens you want. With two or more, Ultron joins to lead them.",
  later: "You can always add or remove citizens later.",
  none: "Pick someone to start with",   // the last button, in a release with no Jarvis and nobody ticked
  settingUp: "Setting up…",
} as const;

// A citizen's name as a person reads it.
const SHOWN: Record<string, string> = { MissMinutes: "Miss Minutes" };
export const shownName = (n: string) => SHOWN[n] ?? n;

export type Door = "jarvis" | "team";
// accounts: the Claude account picked for a ticked citizen, where the computer has more than one.
export interface Doors { door: Door; pick: Pick; accounts: Readonly<Record<string, string>> }

export const openDoors = (): Doors => ({ door: "jarvis", pick: emptyPick(), accounts: {} });

// Tapping a choice: the one already picked stays as it is; the other starts with no ticks and no account picks.
export function choose(s: Doors, door: Door): Doors {
  return s.door === door ? s : { door, pick: emptyPick(), accounts: {} };
}

export function setAccount(s: Doors, name: string, account: string): Doors {
  return { ...s, accounts: { ...s.accounts, [name]: account } };
}

// A tick goes to the picker. It counts only where the picker shows (doorsView): inside Pick my team, or in a release
// with no Jarvis, whose step opens on the picker while its door still reads "jarvis".
export function tick(s: Doors, name: string): Doors {
  return { ...s, pick: toggle(s.pick, name) };
}

// The step as the last Start left it, from the citizens and accounts it sent, so a rebuilt screen keeps the pick
// (setup.tsx's seed). None sent was Jarvis alone, which Just Jarvis starts exactly.
export function doorsFrom(citizens: readonly string[], accounts: Readonly<Record<string, string>>): Doors {
  return citizens.length ? { door: "team", pick: pickFrom(citizens), accounts } : openDoors();
}

export interface DoorsView {
  door: Door;
  choices: boolean;          // the two choices show: only in a release that has Jarvis
  teamOpen: boolean;         // the tick list shows
  guide: string;             // the line above the tick list
  later: string;             // the add-or-remove-later line, under the group
  citizens: string[];        // what the Start step sends; none means Jarvis alone
  ultron: UltronState;
  canStart: boolean;
  start: string;             // the last button's words
}

const andList = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export function doorsView(s: Doors, hasJarvis: boolean): DoorsView {
  // With no Jarvis in the release there is no Just Jarvis, so the picker shows at once.
  const teamOpen = !hasJarvis || s.door === "team";
  const v = view(teamOpen ? s.pick : emptyPick());
  const names = [...v.citizens.map(shownName), ...(hasJarvis ? ["Jarvis"] : [])];
  return {
    door: hasJarvis ? s.door : "team",
    choices: hasJarvis,
    teamOpen,
    guide: hasJarvis ? DOORS.guide : DOORS.guideNoJarvis,
    later: DOORS.later,
    citizens: v.citizens,
    ultron: v.ultron,
    canStart: names.length > 0,
    start: names.length ? `Set up my house with ${andList(names)}` : DOORS.none,
  };
}
