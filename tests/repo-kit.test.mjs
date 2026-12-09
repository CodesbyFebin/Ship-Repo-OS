import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { scanRepoKit, inferRepoKit, generateRepoKit } from "../src/lib/shipos/repo-kit.mjs";

const meta = { full_name: "octocat/python-demo", description: "HTTP demo", default_branch: "main", language: "Python", stargazers_count: 4, forks_count: 1 };
const files = { "main.py": "from fastapi import FastAPI\napp = FastAPI()", "requirements.txt": "fastapi==1.0\n", ".env.example": "# comments\nPUBLIC_KEY=example-value\n" };
const blobs = Object.entries(files).map(([path, text]) => ({
  path, type: "blob", size: Buffer.byteLength(text),
  sha: createHash("sha1").update(`blob ${Buffer.byteLength(text)}\0`).update(text).digest("hex"),
}));
const tree = { sha: "tree-sha", truncated: false, tree: blobs };

test("repository kit uses two API requests and matching raw blobs", async () => {
  const urls = [];
  const stages = [];
  const request = async (url, options) => {
    urls.push(url);
    if (urls.length <= 2) return Response.json(urls.length === 1 ? meta : tree);
    assert.equal(options.headers, undefined);
    return new Response(files[url.split("/").at(-1)]);
  };
  const kit = await scanRepoKit("github.com/octocat/python-demo", stage => stages.push(stage), request);
  assert.deepEqual(stages, [0, 1, 2, 3, 4]);
  assert.equal(urls.filter(url => url.startsWith("https://api.github.com/")).length, 2);
  assert.ok(urls[1].endsWith("/git/trees/main?recursive=1"));
  assert.equal(kit.spec.projectType.value, "FastAPI");
  assert.equal(kit.spec.run.value, "uvicorn main:app --reload");
  assert.deepEqual(kit.spec.configKeys, ["PUBLIC_KEY"]);
  assert.doesNotMatch(JSON.stringify(kit), /example-value|npm install/);
  assert.match(kit.outputs.demo[180], /–180s · Outro/);
  assert.equal((kit.outputs.slides.match(/^## /gm) ?? []).length, 12);
  assert.deepEqual(kit.outputs, generateRepoKit(kit.spec));
});

test("repository kit keeps unsupported run commands absent and reports incomplete trees", () => {
  const spec = inferRepoKit({ ...meta, full_name: "octocat/docs", description: null }, { ...tree, truncated: true, tree: [] }, {});
  assert.equal(spec.run, null);
  assert.equal(spec.install, null);
  assert.equal(spec.complete, false);
});

test("raw content from a moved branch cannot supply evidence for the scanned tree", async () => {
  const kit = await scanRepoKit(meta.full_name, undefined, async url => {
    if (url.includes("/git/trees/")) return Response.json(tree);
    if (url.startsWith("https://api.github.com/")) return Response.json(meta);
    return new Response("moved");
  });
  assert.deepEqual(kit.spec.scrapedFiles, []);
  assert.equal(kit.spec.run, null);
});
