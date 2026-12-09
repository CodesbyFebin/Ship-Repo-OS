import assert from "node:assert/strict";
import test from "node:test";
import { buildDemoScript, installCommand } from "../src/lib/shipos/demo-shared.ts";

test("demo setup recommends only a declared package script", () => {
  const repo = { detected: { packageManager: "bun", scripts: {} }, manifest: { scripts: {} }, rootFiles: [] };
  assert.equal(installCommand(repo), "bun install");
  repo.manifest.scripts.start = "node server.js";
  assert.equal(installCommand(repo), "bun install && bun run start");
  repo.detected.scripts.dev = "next dev";
  assert.equal(installCommand(repo), "bun install && bun run dev");
});

test("the three-minute Demo Maker preset closes with a call to action at 180 seconds", () => {
  const repo = {
    owner: "octocat", repo: "hello", stars: 0, forks: 0, contributors: [],
    detected: { language: "TypeScript", frameworks: [] }, rootFiles: [], ciWorkflows: [],
  };
  for (const audit of [null, {
    score: 80, grade: "B", stats: { checksPassed: 4, checksTotal: 5, fixFiles: [] },
    fixes: [], categories: [], roadmap: [],
  }]) {
    const script = buildDemoScript(repo, audit, { targetSeconds: 180, style: "launch" });
    assert.equal(script.totalDuration, 180);
    assert.equal(script.scenes.at(-1).act, "launch");
    assert.ok(script.scenes.every(({ duration }) => duration > 0));
  }
});
