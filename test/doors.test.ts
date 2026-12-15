// Setup's two doors on "Who would you like to start with?" (the owner's card, 2026-12-14 7:24 PM CST): "Just Jarvis
// (recommended, unless you already know you have specific use cases)" or "Pick my team", and a line that citizens can
// always be added or removed later.
//   node --test test/doors.test.ts
import "./scratch-tmp.mjs"; // first: this file's temp folders are removed when it ends
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { DOORS, back, choose, doorsFrom, doorsView, openDoors, tick } from "../shared/doors.ts";

test("the step opens on the two doors, with the add-or-remove-later line, and Start waits for a door", () => {
  const v = doorsView(openDoors(), true);
  assert.equal(v.screen, "doors");
  assert.match(v.later ?? "", /add or remove citizens later/);
  assert.equal(v.canStart, false);
  assert.equal(DOORS.jarvis, "Just Jarvis (recommended, unless you already know you have specific use cases)");
  assert.equal(DOORS.team, "Pick my team");
});

test("Just Jarvis ends the pick: Start sends no pack, so the house starts with Jarvis alone", () => {
  const v = doorsView(choose("jarvis"), true);
  assert.equal(v.screen, "jarvis");
  assert.deepEqual(v.citizens, []);
  assert.equal(v.canStart, true);
  assert.equal(v.later, null);
  // nothing can be ticked behind the Jarvis door
  assert.deepEqual(doorsView(tick(choose("jarvis"), "Verro"), true).citizens, []);
});

test("Pick my team shows the picker, and the Ultron rule holds", () => {
  const team = choose("team");
  assert.equal(doorsView(team, true).screen, "team");
  assert.equal(doorsView(team, true).canStart, true);   // none ticked starts Jarvis alone, as today's picker does
  const two = tick(tick(team, "Verro"), "Vision");
  assert.deepEqual(doorsView(two, true).citizens, ["Ultron", "Verro", "Vision"]);
  assert.equal(doorsView(two, true).ultron, "locked-on");
  const one = tick(two, "Vision");
  assert.deepEqual(doorsView(one, true).citizens, ["Verro"]);
  assert.equal(doorsView(one, true).ultron, "free-off");
});

test("the way back returns to the two doors and clears the pick", () => {
  const picked = tick(tick(choose("team"), "Verro"), "Vision");
  const b = back();
  assert.notDeepEqual(picked.pick.packs, []);
  assert.equal(doorsView(b, true).screen, "doors");
  assert.deepEqual(b.pick.packs, []);
  assert.equal(b.pick.ultronByHand, false);
  // and the team door opened again starts empty
  assert.deepEqual(doorsView(choose("team"), true).citizens, []);
  assert.equal(doorsView(back(), true).screen, "doors");
});

test("a release without Jarvis has no Jarvis door: the picker shows at once, with no way back", () => {
  const v = doorsView(openDoors(), false);
  assert.equal(v.screen, "team");
  assert.equal(v.canGoBack, false);
  assert.equal(v.canStart, false);   // nobody ticked and no Jarvis: nobody to start with
  assert.equal(doorsView(tick(openDoors(), "Verro"), false).canStart, true);
  assert.equal(doorsView(choose("team"), true).canGoBack, true);
});

test("a rebuilt screen comes back behind the door the last Start used", () => {
  const j = doorsFrom([]);
  assert.equal(doorsView(j, true).screen, "jarvis");
  const t = doorsFrom(["Ultron", "Verro", "Vision"]);
  assert.equal(doorsView(t, true).screen, "team");
  assert.deepEqual(doorsView(t, true).citizens, ["Ultron", "Verro", "Vision"]);
});

// The drawing itself is checked in test/doors.render.test.ts; this checks the setup screen places it.
test("the setup screen places the two doors and the way back", () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, "..", "client", "setup.tsx"), "utf8");
  for (const piece of ["<TwoDoors ", "<BackToDoors ", "doorsView("]) assert.ok(src.includes(piece), piece);
});
