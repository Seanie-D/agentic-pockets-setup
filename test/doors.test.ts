// Setup's step 4, "Who would you like to start with?", as one stacked group of two choices (the owner's pick of
// option C, 2026-12-14): Just Jarvis, recommended and chosen when the page opens, or Pick my team, whose tick list
// opens inside it. Tapping the other choice is the way back. The last button always reads as setting up the house.
//   node --test test/doors.test.ts
import "./scratch-tmp.mjs"; // first: this file's temp folders are removed when it ends
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DOORS, choose, doorsFrom, doorsView, openDoors, setAccount, tick } from "../shared/doors.ts";

test("the step opens with Just Jarvis chosen, and the last button is live: Set up my house with Jarvis", () => {
  const v = doorsView(openDoors(), true);
  assert.equal(v.door, "jarvis");
  assert.equal(v.choices, true);
  assert.equal(v.teamOpen, false);
  assert.deepEqual(v.citizens, []);
  assert.equal(v.canStart, true);
  assert.equal(v.start, "Set up my house with Jarvis");
  assert.equal(v.later, "You can always add or remove citizens later.");
  assert.equal(DOORS.jarvis, "Just Jarvis");
  assert.equal(DOORS.recommended, "Recommended");
  assert.equal(DOORS.jarvisLine, "Unless you already know you have specific use cases.");
  assert.equal(DOORS.team, "Pick my team");
  assert.equal(DOORS.teamLine, "For when you already know the jobs.");
  // nothing can be ticked while Just Jarvis is chosen
  assert.deepEqual(doorsView(tick(openDoors(), "Verro"), true).citizens, []);
});

test("Pick my team opens the tick list inside it, with its guide line, and the Ultron rule holds", () => {
  const team = choose(openDoors(), "team");
  const v = doorsView(team, true);
  assert.equal(v.teamOpen, true);
  assert.equal(v.guide, "Tick the citizens you want. Jarvis comes with every house. With two or more, Ultron joins to lead them.");
  assert.equal(v.canStart, true);   // none ticked starts Jarvis alone
  assert.equal(v.start, "Set up my house with Jarvis");
  const two = tick(tick(team, "Verro"), "Vision");
  assert.deepEqual(doorsView(two, true).citizens, ["Ultron", "Verro", "Vision"]);
  assert.equal(doorsView(two, true).ultron, "locked-on");
  assert.equal(doorsView(two, true).start, "Set up my house with Ultron, Verro, Vision and Jarvis");
  const one = tick(two, "Vision");
  assert.deepEqual(doorsView(one, true).citizens, ["Verro"]);
  assert.equal(doorsView(one, true).ultron, "free-off");
  assert.equal(doorsView(one, true).start, "Set up my house with Verro and Jarvis");
  assert.equal(doorsView(tick(team, "MissMinutes"), true).start, "Set up my house with Miss Minutes and Jarvis");
});

test("tapping the other choice is the way back: to Just Jarvis clears the team's ticks", () => {
  const picked = tick(tick(choose(openDoors(), "team"), "Verro"), "Vision");
  assert.deepEqual(choose(picked, "team"), picked);   // the choice already picked keeps its ticks
  const j = choose(picked, "jarvis");
  assert.equal(doorsView(j, true).door, "jarvis");
  assert.deepEqual(j.pick.packs, []);
  assert.equal(j.pick.ultronByHand, false);
  assert.deepEqual(doorsView(j, true).citizens, []);
  assert.deepEqual(doorsView(choose(j, "team"), true).citizens, []);   // the team opened again starts empty
  assert.ok(!("back" in DOORS));
});

test("a team's account picks go with its ticks: switching to Just Jarvis and back starts them fresh", () => {
  const picked = setAccount(tick(choose(openDoors(), "team"), "Verro"), "Verro", "claude-personal");
  assert.deepEqual(picked.accounts, { Verro: "claude-personal" });
  assert.deepEqual(choose(picked, "team").accounts, { Verro: "claude-personal" });
  assert.deepEqual(choose(picked, "jarvis").accounts, {});
  assert.deepEqual(choose(choose(picked, "jarvis"), "team").accounts, {});
});

test("a release without Jarvis has no two choices: the tick list shows straight away", () => {
  const v = doorsView(openDoors(), false);
  assert.equal(v.choices, false);
  assert.equal(v.teamOpen, true);
  assert.doesNotMatch(v.guide, /Jarvis/);
  assert.equal(v.canStart, false);   // nobody ticked and no Jarvis: nobody to start with
  const verro = doorsView(tick(openDoors(), "Verro"), false);
  assert.equal(verro.canStart, true);
  assert.deepEqual(verro.citizens, ["Verro"]);
  assert.equal(verro.start, "Set up my house with Verro");
  assert.equal(doorsView(tick(tick(openDoors(), "Verro"), "Vision"), false).start, "Set up my house with Ultron, Verro and Vision");
});

test("the last button never reads Choose who to start with, in any state", () => {
  const states = [openDoors(), choose(openDoors(), "team"), tick(choose(openDoors(), "team"), "Friday"), choose(tick(choose(openDoors(), "team"), "Friday"), "jarvis")];
  for (const has of [true, false]) for (const st of states) {
    const v = doorsView(st, has);
    assert.doesNotMatch(v.start, /Choose who to start with/);
    if (v.canStart) assert.match(v.start, /^Set up my house with /);
  }
});

test("a rebuilt screen comes back on the choice the last Start used, with its ticks", () => {
  assert.equal(doorsView(doorsFrom([], {}), true).door, "jarvis");
  const t = doorsFrom(["Ultron", "Verro", "Vision"], { Verro: "claude-personal" });
  assert.equal(doorsView(t, true).door, "team");
  assert.deepEqual(t.accounts, { Verro: "claude-personal" });
  assert.deepEqual(doorsView(t, true).citizens, ["Ultron", "Verro", "Vision"]);
});

// The drawing itself is checked in test/doors.render.test.ts; this checks the setup screen places it, and that step 4
// draws its tick boxes instead of writing them as text characters.
test("the setup screen places the stacked group and its drawn tick cards, and keeps no old words", () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, "..", "client", "setup.tsx"), "utf8");
  for (const piece of ["<StartWith ", "<TickCard ", "doorsView(", "dv.start"]) assert.ok(src.includes(piece), piece);
  const step4 = src.slice(src.indexOf("4. Who would you like to start with?"), src.indexOf("5. How your citizens run"));
  assert.ok(step4.length > 0);
  assert.doesNotMatch(step4, /[☐☑]/);
  const draw = fs.readFileSync(path.join(import.meta.dirname, "..", "client", "doors.tsx"), "utf8");
  for (const old of ["Back to the two choices", "Choose who to start with", "BackToDoors"]) {
    assert.ok(!src.includes(old), old);
    assert.ok(!draw.includes(old), old);
  }
});
