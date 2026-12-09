import { spawn } from "node:child_process";
import { openAsBlob } from "node:fs";
import { readFile, realpath } from "node:fs/promises";
import { basename, join } from "node:path";
import { companions, companionUrl } from "../src/lib/shipos/production/companions.mjs";

const usage = `Usage:
  node scripts/companion.mjs list
  node scripts/companion.mjs launch <tool-id> <extracted-directory>
  node scripts/companion.mjs open-post-draft <open-post-draft.json>
  node scripts/companion.mjs freefield-apps
  node scripts/companion.mjs freefield-run <app-id> [--value <input-id> <value>] [--file <input-id> <file>]
  node scripts/companion.mjs freefield-status <run-id>
  node scripts/companion.mjs youtube-generate <youtube-agent-request.json>

Set SHIPOS_COMPANION_URL to override the local service address.
Use OPEN_POST_API_TOKEN or YOUTUBE_AGENT_API_KEY only if the corresponding service requires it.`;

async function readObject(file) {
  if (!file) throw new Error("Pass a JSON file.");
  const text = await readFile(file, "utf8");
  if (text.length > 100000) throw new Error("Use a JSON file under 100 KB.");
  const data = JSON.parse(text);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Expected a JSON object.");
  return data;
}

function safeId(value) {
  if (!value || !/^[a-zA-Z0-9_-]{1,100}$/.test(value)) throw new Error("Use a valid app, run or input ID.");
  return value;
}

async function request(defaultPort, path, options = {}) {
  const url = new URL(companionUrl(process.env.SHIPOS_COMPANION_URL || `http://127.0.0.1:${defaultPort}`));
  url.pathname = url.pathname.replace(/\/$/, "") + path;
  url.search = "";
  url.hash = "";
  const response = await fetch(url, { ...options, redirect: "error", signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Companion returned HTTP ${response.status}. Check its address, configuration and logs.`);
  console.log(JSON.stringify(await response.json(), null, 2));
}

async function launch(id, path) {
  const app = companions.find(item => item.id === id);
  if (!app) throw new Error("Unknown companion. Run list for tool IDs.");
  if (!app.run || !app.packageName) throw new Error("Install BRAG as an agent skill using its extracted README.");
  if (!path) throw new Error(`Pass the directory extracted from ${app.archive}.`);
  const directory = await realpath(path);
  const pkg = await readObject(join(directory, "package.json"));
  const [command, ...args] = app.run;
  if (pkg.name !== app.packageName || typeof pkg.scripts?.[args.at(-1)] !== "string") {
    throw new Error(`This directory does not match the expected ${app.packageName} package and entry point.`);
  }
  // The companion process owns its own config and dependencies.
  const env = { ...process.env };
  if (app.port) {
    env.HOST = "127.0.0.1";
    env.FREEFIELD_HOST = "127.0.0.1";
    env.PORT = String(app.port);
  }
  const child = spawn(command, args, { cwd: directory, env, stdio: "inherit" });
  await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code && !signal) reject(new Error(`Companion exited with status ${code}.`));
      else resolve();
    });
  });
}

const [command, ...args] = process.argv.slice(2);
try {
  if (!command || ["help", "--help", "-h"].includes(command)) console.log(usage);
  else if (command === "list") {
    for (const app of companions) console.log(`${app.id}\t${app.name}\t${app.archive}`);
  } else if (command === "launch") {
    await launch(...args);
  } else if (command === "open-post-draft") {
    const payload = await readObject(args[0]);
    if (typeof payload.content !== "string" || !payload.content.trim()) throw new Error("The draft needs post copy.");
    const token = process.env.OPEN_POST_API_TOKEN;
    await request(3470, "/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ content: payload.content, platformOverrides: payload.platformOverrides, status: "draft" }),
    });
  } else if (command === "freefield-apps") {
    await request(3472, "/api/apps");
  } else if (command === "freefield-status") {
    await request(3472, `/api/history/${safeId(args[0])}`);
  } else if (command === "freefield-run") {
    const [app, ...inputs] = args;
    const form = new FormData();
    for (let i = 0; i < inputs.length; i += 3) {
      const [flag, id, value] = inputs.slice(i, i + 3);
      if (!value || !["--file", "--value"].includes(flag)) throw new Error("Use --file or --value followed by the input ID and a value.");
      if (flag === "--file") form.append(safeId(id), await openAsBlob(value), basename(value));
      else form.append(safeId(id), value);
    }
    await request(3472, `/api/apps/${safeId(app)}/run`, { method: "POST", body: form });
  } else if (command === "youtube-generate") {
    const payload = await readObject(args[0]);
    if (typeof payload.topic !== "string" || !payload.topic.trim() || payload.autoPublish !== false) {
      throw new Error("Use the reviewed YouTube generation request exported by ShipOS.");
    }
    const token = process.env.YOUTUBE_AGENT_API_KEY;
    await request(3456, "/generate", {
      method: "POST", headers: { "Content-Type": "application/json", ...(token ? { "x-api-key": token } : {}) },
      body: JSON.stringify({ topic: payload.topic, style: "tutorial", autoPublish: false }),
    });
  } else throw new Error(usage);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Companion command failed.");
  process.exitCode = 1;
}
