// The two-door screen drawn for real: client/doors.tsx rendered to markup through the house plugin's render kit
// (react-native-web), so a screen that left out the add-or-remove-later line, a door or the way back fails here.
// Skipped where the kit is not on this computer.
//   node --test test/doors.render.test.ts
import "./scratch-tmp.mjs"; // first: this file's temp folders are removed when it ends
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { DOORS, choose, doorsView, openDoors } from "../shared/doors.ts";

const here = import.meta.dirname;
const kit = path.resolve(here, "../../../../plugins/agentic-pockets");
const mods = path.join(kit, "node_modules");

async function draw(dv: ReturnType<typeof doorsView>): Promise<string> {
  const { build } = await import(path.join(mods, "esbuild", "lib", "main.js"));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "doors-render-"));
  const entry = path.join(out, "entry.tsx");
  fs.writeFileSync(entry, `import { renderToStaticMarkup } from "react-dom/server";
import { TwoDoors, BackToDoors } from ${JSON.stringify(path.join(here, "..", "client", "doors.tsx"))};
const s = { card: {}, p: {}, muted: {}, quiet: {}, quietText: {} };
export const html = (dv) => renderToStaticMarkup(<><TwoDoors s={s} dv={dv} onChoose={() => {}} /><BackToDoors s={s} dv={dv} onBack={() => {}} /></>);
`);
  await build({
    entryPoints: [entry], outfile: path.join(out, "entry.cjs"), bundle: true, format: "cjs", platform: "node", jsx: "automatic", logLevel: "error",
    loader: { ".js": "jsx" }, define: { "process.env.NODE_ENV": '"production"' },
    alias: { react: path.join(mods, "react"), "react-dom": path.join(mods, "react-dom"), "react-native": path.join(mods, "react-native-web") },
  });
  try { return createRequire(import.meta.url)(path.join(out, "entry.cjs")).html(dv); }
  finally { fs.rmSync(out, { recursive: true, force: true }); }
}

const noKit = !fs.existsSync(path.join(mods, "react-native-web"));

test("the two-door screen draws both doors and the add-or-remove-later line, and no way back", { skip: noKit }, async () => {
  const html = await draw(doorsView(openDoors(), true));
  for (const words of [DOORS.jarvis, DOORS.team, DOORS.later]) assert.ok(html.includes(words), words);
  assert.ok(!html.includes(DOORS.back));
});

test("behind a door the doors and the later line are gone, and the way back shows", { skip: noKit }, async () => {
  for (const door of ["jarvis", "team"] as const) {
    const html = await draw(doorsView(choose(door), true));
    for (const words of [DOORS.jarvis, DOORS.team, DOORS.later]) assert.ok(!html.includes(words), `${door}: ${words}`);
    assert.ok(html.includes(DOORS.back), door);
  }
});
