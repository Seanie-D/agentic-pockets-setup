// Step 4's stacked group drawn for real: client/doors.tsx rendered to markup through the house plugin's render kit
// (react-native-web), so a group that left out a choice, its Recommended tag, the later line or the tick list, or that
// wrote a tick box as a text character, fails here. Skipped where the kit is not on this computer.
//   node --test test/doors.render.test.ts
import "./scratch-tmp.mjs"; // first: this file's temp folders are removed when it ends
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { DOORS, choose, doorsView, openDoors, tick } from "../shared/doors.ts";

const here = import.meta.dirname;
const kit = path.resolve(here, "../../../../plugins/agentic-pockets");
const mods = path.join(kit, "node_modules");

// The group with the four packs inside it as tick cards, the way setup.tsx places them; `on` names the ticked ones.
async function draw(dv: ReturnType<typeof doorsView>, on: string[]): Promise<string> {
  const { build } = await import(path.join(mods, "esbuild", "lib", "main.js"));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "doors-render-"));
  const entry = path.join(out, "entry.tsx");
  fs.writeFileSync(entry, `import { renderToStaticMarkup } from "react-dom/server";
import { StartWith, TickCard } from ${JSON.stringify(path.join(here, "..", "client", "doors.tsx"))};
const s = { p: {}, muted: {}, title: {}, card: {}, picked: {}, locked: {}, tag: {}, tagText: {} };
const c = { accent: "#22c55e", accentForeground: "#052e16", border: "#3f3f46", foregroundMuted: "#a1a1aa" };
export const html = (dv, on) => renderToStaticMarkup(<StartWith s={s} c={c} dv={dv} onChoose={() => {}}>
  {["Verro", "MissMinutes", "Vision", "Friday"].map((n) => <TickCard key={n} s={s} c={c} on={on.includes(n)} title={n} onPress={() => {}} />)}
</StartWith>);
`);
  await build({
    entryPoints: [entry], outfile: path.join(out, "entry.cjs"), bundle: true, format: "cjs", platform: "node", jsx: "automatic", logLevel: "error",
    loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"' },
    alias: { react: path.join(mods, "react"), "react-dom": path.join(mods, "react-dom"), "react-native": path.join(mods, "react-native-web") },
  });
  try { return createRequire(import.meta.url)(path.join(out, "entry.cjs")).html(dv, on); }
  finally { fs.rmSync(out, { recursive: true, force: true }); }
}

const noKit = !fs.existsSync(path.join(mods, "react-native-web"));
// The tags of one role, and how many of them are checked, whatever order the kit writes their attributes in.
const tags = (html: string, role: string) => (html.match(/<[^>]+>/g) ?? []).filter((x) => x.includes(`role="${role}"`));
const checked = (html: string, role: string) => tags(html, role).filter((x) => x.includes('aria-checked="true"')).length;

test("on open, both choices show with Just Jarvis picked and Recommended, the later line under them, and no tick list", { skip: noKit }, async () => {
  const html = await draw(doorsView(openDoors(), true), []);
  for (const words of [DOORS.jarvis, DOORS.recommended, DOORS.jarvisLine, DOORS.team, DOORS.teamLine, DOORS.later]) assert.ok(html.includes(words), words);
  assert.equal(tags(html, "radio").length, 2);
  assert.equal(checked(html, "radio"), 1);
  assert.ok(html.indexOf(DOORS.jarvis) < html.indexOf(DOORS.team), "Just Jarvis comes first");
  assert.ok(!html.includes(DOORS.guide), "no tick list behind Just Jarvis");
  assert.ok(!html.includes("Verro"));
  assert.ok(!html.includes("Back to the two choices"));
  assert.doesNotMatch(html, /[☐☑]/);
});

test("Pick my team opens the tick list inside it: drawn boxes, two ticked, both choices still there", { skip: noKit }, async () => {
  const dv = doorsView(tick(tick(choose(openDoors(), "team"), "MissMinutes"), "Vision"), true);
  const html = await draw(dv, ["MissMinutes", "Vision"]);
  for (const words of [DOORS.jarvis, DOORS.team, DOORS.guide, DOORS.later, "Verro", "Friday"]) assert.ok(html.includes(words), words);
  assert.equal(tags(html, "checkbox").length, 4);
  assert.equal(checked(html, "checkbox"), 2);
  assert.ok(html.indexOf(DOORS.guide) > html.indexOf(DOORS.team) && html.indexOf(DOORS.guide) < html.indexOf(DOORS.later), "the list sits inside Pick my team, above the later line");
  assert.ok(!html.includes("Back to the two choices"));
  assert.doesNotMatch(html, /[☐☑]/);
});

test("a release without Jarvis draws the tick list straight away, with no choices", { skip: noKit }, async () => {
  const html = await draw(doorsView(openDoors(), false), []);
  assert.equal(tags(html, "radio").length, 0);
  assert.ok(!html.includes(DOORS.jarvis));
  assert.ok(html.includes("Verro"));
  assert.ok(html.includes(DOORS.later));
});
