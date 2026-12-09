import { createHash } from "node:crypto";
import { parseIdentity, readmePath } from "./workbench/evidence.mjs";

const manifests = /^(?:package\.json|pyproject\.toml|requirements\.txt|Cargo\.toml|go\.mod|Dockerfile|docker-compose\.ya?ml|compose\.ya?ml|\.env\.example|tsconfig\.json|Makefile|prisma\/schema\.prisma|(?:next|vite|nuxt|astro|svelte|vitest|jest|playwright)\.config\.[\w.]+|(?:app|src\/app)\/page\.[jt]sx?|(?:src\/)?(?:main|app)\.py|src\/main\.rs|cmd\/(?:[^/]+\/)?main\.go)$/i;
const lockfiles = [
  ["pnpm-lock.yaml", "pnpm", "pnpm install"], ["bun.lock", "bun", "bun install"], ["bun.lockb", "bun", "bun install"],
  ["yarn.lock", "yarn", "yarn install"], ["package-lock.json", "npm", "npm ci"],
  ["poetry.lock", "Poetry", "poetry install"], ["Pipfile", "Pipenv", "pipenv install"],
  ["requirements.txt", "pip", "pip install -r requirements.txt"], ["Cargo.lock", "Cargo", "cargo build"], ["go.sum", "Go", "go mod download"],
];
const entries = /^(?:(?:src\/)?(?:index|main|server|app)\.[jt]sx?|(?:src\/)?(?:app|main)\.py|manage\.py|src\/main\.rs|(?:cmd\/(?:[^/]+\/)?)?main\.go|(?:src\/)?app\/page\.[jt]sx?|lib\/main\.dart)$/;

function jsonObject(source) {
  try {
    const data = JSON.parse(source ?? "");
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {}
  return {};
}

function strings(record) {
  return Object.entries(record ?? {}).filter(([, value]) => typeof value === "string");
}

function clean(text) {
  return String(text ?? "").replace(/[\x00-\x1f\x7f]/g, " ").trim();
}

function md(text) {
  return clean(text).replace(/[&<>]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char])
    .replace(/[\\`*_{}\[\]|]/g, "\\$&");
}

export function inferRepoKit(meta, tree, files) {
  const paths = [...new Set(tree.tree.filter(item => item.type === "blob").map(item => item.path))].sort();
  const has = path => paths.includes(path);
  const first = pattern => paths.find(path => pattern.test(path));
  const pkg = jsonObject(files["package.json"]);
  const nodeDependencies = strings(pkg.dependencies);
  const declared = name => strings(pkg.dependencies).concat(strings(pkg.devDependencies)).some(([key]) => key === name);
  const python = ["main.py", "app.py", "src/main.py", "src/app.py"].find(path => /\bfrom\s+fastapi\s+import\b|\bimport\s+fastapi\b/.test(files[path] ?? ""));
  const frameworks = [
    ["Next.js", first(/^next\.config\.|^(?:src\/)?app\/layout\.[jt]sx?$/) || (declared("next") && "package.json")],
    ["Nuxt", first(/^nuxt\.config\./)], ["Astro", first(/^astro\.config\./)], ["SvelteKit", first(/^svelte\.config\./)],
    [first(/\.[jt]sx$/) ? "Vite React" : first(/\.vue$/) ? "Vite Vue" : "Vite", first(/^vite\.config\./)],
    ["Django", has("manage.py") && "manage.py"], ["FastAPI", python],
    ["Flask", /\bflask\b/i.test(files["pyproject.toml"] ?? "") && "pyproject.toml"],
    ["Rust CLI", has("Cargo.toml") && has("src/main.rs") && "Cargo.toml + src/main.rs"],
    ["Go", has("go.mod") && "go.mod"],
    ["Express", declared("express") && "package.json"], ["Fastify", declared("fastify") && "package.json"],
    ["React", declared("react") && "package.json"], ["Ruby", first(/^Gemfile$/)], ["PHP", first(/^composer\.json$/)],
    ["Flutter", first(/^pubspec\.yaml$/)], ["Java/Kotlin", first(/^(?:build\.gradle(?:\.kts)?|pom\.xml)$/)],
    ["Python", first(/^(?:pyproject\.toml|requirements\.txt|main\.py|app\.py)$/)],
  ];
  const type = frameworks.find(([, evidence]) => evidence);
  const monorepo = first(/^(?:pnpm-workspace\.yaml|lerna\.json|turbo\.json)$/) || (pkg.workspaces && "package.json workspaces");
  const lock = lockfiles.find(([path], index) => has(path) && (index > 4 || has("package.json")));
  const entryPoints = paths.filter(path => entries.test(path));
  const scripts = strings(pkg.scripts);
  const makeTargets = [...(files.Makefile ?? "").matchAll(/^([\w-]+):(?!=)/gm)].map(([, name]) => name);
  const runScript = scripts.find(([name]) => name === "dev") ?? scripts.find(([name]) => name === "start");
  const pm = lock?.[1] ?? "";
  const jsManager = ["pnpm", "bun", "yarn", "npm"].includes(pm);
  let run = null;
  if (jsManager && runScript) run = { value: `${pm} run ${runScript[0]}`, evidence: [lock[0], `package.json scripts.${runScript[0]}`] };
  else if (type?.[0] === "FastAPI" && /\bapp\s*=\s*(?:fastapi\.)?FastAPI\s*\(/.test(files[python] ?? "")) run = { value: `uvicorn ${python.slice(0, -3).replaceAll("/", ".")}:app --reload`, evidence: [python] };
  else if (type?.[0] === "Django") run = { value: "python manage.py runserver", evidence: ["manage.py"] };
  else if (type?.[0] === "Rust CLI") run = { value: "cargo run", evidence: ["Cargo.toml", "src/main.rs"] };
  else if (type?.[0] === "Go" && paths.includes("main.go")) run = { value: "go run .", evidence: ["go.mod", "main.go"] };
  else if (type?.[0] === "Go" && entryPoints.some(path => /^cmd\/(?:[\w.-]+\/)?main\.go$/.test(path))) {
    const entry = entryPoints.find(path => /^cmd\/(?:[\w.-]+\/)?main\.go$/.test(path));
    run = { value: `go run ./${entry.slice(0, -"/main.go".length)}`, evidence: ["go.mod", entry] };
  }
  /** @type {Array<[string, RegExp]>} */
  const featureRules = [
    ["Authentication code", /(?:^|\/)(?:auth|authentication)\//], ["Prisma schema", /(?:^|\/)prisma\/schema\.prisma$/],
    ["Models", /(?:^|\/)models\//], ["GitHub Actions", /^\.github\/workflows\/.*\.ya?ml$/],
    ["Tests", /(?:^|\/)(?:tests?|__tests__)\/|\.(?:test|spec)\.[a-z]+$|_test\.go$/],
    ["Docker", /(?:^|\/)Dockerfile$/], ["Compose", /^(?:docker-)?compose\.ya?ml$/], ["API handlers", /(?:^|\/)(?:app\/api|pages\/api|routes)\//],
    ["Components", /(?:^|\/)components\//], ["Tailwind configuration", /(?:^|\/)tailwind\.config\./], ["Browser test configuration", /(?:^|\/)(?:playwright|cypress)\.config\./],
    ["Migrations", /(?:^|\/)migrations\//], ["Documentation", /^docs\//], ["Examples", /^examples\//], ["Internationalization files", /(?:^|\/)(?:locales|i18n)\//],
    ["GitHub issue templates", /^\.github\/ISSUE_TEMPLATE\//], ["Security policy", /(?:^|\/)SECURITY\.md$/i],
    ["Benchmarks", /(?:^|\/)(?:benchmarks|benches)\//], ["CLI files", /(?:^|\/)(?:bin|cli|cmd)\//],
    ["Public assets", /^public\//], ["TypeScript configuration", /^tsconfig\.json$/], ["Lint configuration", /(?:^|\/)(?:eslint\.config\.|\.eslintrc)/],
  ];
  const features = featureRules.flatMap(([name, pattern]) => {
    const evidence = first(pattern);
    return evidence ? [{ name, evidence }] : [];
  });
  const apiRoutes = paths.flatMap(path => {
    const app = path.match(/^(?:src\/)?app\/(api(?:\/.*)?)\/route\.[jt]sx?$/);
    const pages = path.match(/^(?:src\/)?pages\/(api\/.*)\.[jt]sx?$/);
    if (app) return [{ path, route: "/" + app[1].split("/").filter(segment => !/^\(.*\)$/.test(segment)).join("/") }];
    if (pages) return [{ path, route: "/" + pages[1].replace(/\/index$/, "") }];
    if (/^(?:src\/)?routes\//.test(path)) return [{ path, route: null }];
    return [...(files[path] ?? "").matchAll(/^\s*@(?:app|router)\.(get|post|patch|put|delete|head|options)\s*\(\s*["'](\/[^"'\n]*)["']/gm)]
      .map(([, method, route]) => ({ path, route: `${method.toUpperCase()} ${route}` }));
  });
  const textDependencies = [
    ["requirements.txt", /^\s*([\w.-]+(?:\[[^\]\n]+\])?)\s*([<>=!~][^#\n]+)?\s*$/gm],
    ["go.mod", /^\s*(?:require\s+)?([\w.-]+\.[\w./-]+)\s+(v[\w.+-]+)(?:\s*\/\/[^\n]*)?\s*$/gm],
    ["Cargo.toml", /^\s*([\w-]+)\s*=\s*"([^"\n]+)"/gm],
    ["pyproject.toml", /^\s*["']([\w.-]+)\s*([<>=!~][^"'\n]+)?["']\s*,?\s*$/gm],
  ];
  const dependencies = nodeDependencies.map(([name, version]) => ({ name, version, path: "package.json" }));
  for (const [path, pattern] of textDependencies) {
    let content = files[path] ?? "";
    if (path === "Cargo.toml") content = content.match(/^\[dependencies\]\s*([\s\S]*?)(?=^\[|(?![\s\S]))/m)?.[1] ?? "";
    if (path === "pyproject.toml") content = content.match(/^dependencies\s*=\s*\[([\s\S]*?)^\]/m)?.[1] ?? "";
    for (const [, name, version] of content.matchAll(pattern)) dependencies.push({ name, version: version?.trim() ?? "", path });
  }
  const configKeys = [...new Set([...((files[".env.example"] ?? "").matchAll(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/gm))].map(([, name]) => name))];
  const structure = [...new Set(paths.filter(path => !/(?:^|\/)(?:node_modules|dist|\.git|\.next|__pycache__|\.venv|target)(?:\/|$)/.test(path))
    .map(path => path.split("/")).map(parts => parts.length > 3 ? parts.slice(0, 3).join("/") + "/…" : parts.join("/"))) ].slice(0, 120);
  const existing = readmePath(paths) || paths.find(path => /^README(?:\.[^/]+)?$/i.test(path));
  return {
    repo: meta.full_name, url: `https://github.com/${meta.full_name}`, branch: meta.default_branch, treeSha: tree.sha, complete: !tree.truncated,
    description: clean(meta.description), language: clean(meta.language), stars: meta.stargazers_count, forks: meta.forks_count,
    topics: meta.topics ?? [], license: meta.license?.spdx_id === "NOASSERTION" ? null : meta.license?.spdx_id,
    homepage: clean(meta.homepage), pushedAt: meta.pushed_at, pathCount: paths.length,
    scrapedFiles: Object.keys(files).sort(), projectType: type ? { value: type[0] + (monorepo ? " monorepo" : ""), evidence: [type[1], ...(monorepo ? [monorepo] : [])] } : null,
    packageManager: lock ? { value: pm, evidence: [lock[0]] } : null,
    install: lock ? { value: lock[2], evidence: [lock[0]] } : null, run, entryPoints, scripts, makeTargets, configKeys, features, apiRoutes, dependencies, structure,
    readme: existing ? { path: existing, length: files[existing]?.length ?? null } : null,
  };
}

/** @param {string} input @param {(stage: number) => void} [progress] */
export async function scanRepoKit(input, progress = () => {}, request = fetch, token = "") {
  const { slug } = parseIdentity(input.trim().replace(/^(?:git@github\.com:|github\.com\/)/i, ""));
  const headers = { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  async function github(path) {
    const response = await request(`https://api.github.com/repos/${path}`, { headers, signal: AbortSignal.timeout(15000), redirect: "error" });
    if (response.status === 403 || response.status === 429) throw new Error("GitHub refused the API request or the rate limit was reached.");
    if (response.status === 404) throw new Error("The public GitHub repository or its default branch could not be found.");
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}.`);
    return response.json();
  }
  progress(0);
  const meta = await github(slug);
  if (meta.private || !meta.default_branch || !meta.full_name) throw new Error("A public GitHub repository with a default branch is required.");
  const canonical = parseIdentity(meta.full_name).slug;
  progress(1);
  const tree = await github(`${canonical}/git/trees/${encodeURIComponent(meta.default_branch)}?recursive=1`);
  const blobs = tree.tree.filter(item => item.type === "blob");
  const paths = blobs.map(item => item.path).sort();
  const displayedReadme = readmePath(paths) || paths.find(path => /^README(?:\.[^/]+)?$/i.test(path));
  const candidates = blobs.filter(({ path, size }) => size <= 256_000 && (path === displayedReadme || manifests.test(path) || /^\.github\/workflows\/[^/]+\.ya?ml$/.test(path)))
    .sort((a, b) => Number(a.path.startsWith(".github/")) - Number(b.path.startsWith(".github/")) || (a.path < b.path ? -1 : 1)).slice(0, 60);
  const files = Object.create(null);
  progress(2);
  // Bound concurrent raw requests. Only public files are read, with no token forwarded.
  for (let offset = 0; offset < candidates.length; offset += 8) {
    await Promise.all(candidates.slice(offset, offset + 8).map(async ({ path, sha }) => {
      try {
        const url = `https://raw.githubusercontent.com/${canonical}/${meta.default_branch.split("/").map(encodeURIComponent).join("/")}/${path.split("/").map(encodeURIComponent).join("/")}`;
        const response = await request(url, { signal: AbortSignal.timeout(8000), redirect: "error" });
        if (response.ok) {
          const bytes = Buffer.from(await response.arrayBuffer());
          if (bytes.length > 256_000) return;
          const hash = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
          if (hash === sha) files[path] = bytes.toString("utf8");
        }
      } catch {
        // Missing contents stay absent from the evidence and generated claims.
      }
    }));
  }
  progress(3);
  const spec = inferRepoKit(meta, tree, files);
  progress(4);
  return { spec, outputs: generateRepoKit(spec) };
}

export function generateRepoKit(spec) {
  const name = md(spec.repo);
  const overview = md(spec.description) || (spec.projectType ? `${name} has a ${md(spec.projectType.value)} project structure.` : `Repository overview for ${name}.`);
  const setup = [
    `git clone ${spec.url}.git`,
    `cd ./${spec.repo.split("/")[1]}`,
    spec.install?.value, spec.run?.value,
  ].filter(Boolean);
  const shell = lines => ["```sh", ...lines, "```"].join("\n");
  const list = values => values.map(value => "- " + value).join("\n");
  const table = (headers, rows) => [
    "| " + headers.join(" | ") + " |", "| " + headers.map(() => "---").join(" | ") + " |",
    ...rows.map(row => "| " + row.map(md).join(" | ") + " |"),
  ].join("\n");
  const features = spec.features.map(({ name, evidence }) => `**${md(name)}** · ${md(evidence)}`);
  const routeLines = spec.apiRoutes.slice(0, 20).map(({ route, path }) => route ? `${md(route)} · ${md(path)}` : md(path));
  const metrics = [`${spec.stars} stars`, `${spec.forks} forks`, spec.license ? md(spec.license) : "", md(spec.language)].filter(Boolean).join(" · ");
  const existing = spec.readme ? `Existing README at ${md(spec.readme.path)}${spec.readme.length === null ? "" : ` (${spec.readme.length} characters read)`}. Review this draft before replacing it.\n\n` : "";
  const readme = [
    existing + `# ${name}`, overview,
    `[![Stars](https://img.shields.io/github/stars/${spec.repo})](${spec.url}/stargazers) [![Forks](https://img.shields.io/github/forks/${spec.repo})](${spec.url}/forks)`,
    features.length && "## Features\n\n" + list(features),
    "## Getting started\n\n" + shell(setup) + (!spec.run ? "\n\nA run command could not be inferred from the available source." : ""),
    spec.structure.length && "## Structure\n\n" + list(spec.structure.map(md)),
    "## Configuration\n\n" + (spec.configKeys.length ? table(["Variable", "Source"], spec.configKeys.map(key => [key, ".env.example"])) : "No environment keys were verified from a root .env.example."),
    (spec.scripts.length || spec.makeTargets.length) && "## Scripts\n\n" + table(["Script", "Command or source"], [...spec.scripts, ...spec.makeTargets.map(target => [target, "Makefile"])]),
    spec.dependencies.length && "## Dependencies\n\n" + table(["Dependency", "Version", "Manifest"], spec.dependencies.slice(0, 15).map(({name, version, path}) => [name, version, path])) + (spec.dependencies.length > 15 ? `\n\n${spec.dependencies.length - 15} additional declared dependencies.` : ""),
    spec.license && `## License\n\n${md(spec.license)}`,
    `## Contributing\n\n[Open an issue](${spec.url}/issues) or [review open pull requests](${spec.url}/pulls).`,
  ].filter(Boolean).join("\n\n");

  const optionalScenes = [
    spec.install && ["Install", spec.install.value],
    spec.run && ["Run", spec.run.value],
    spec.entryPoints.length && ["Entry point", md(spec.entryPoints[0])],
    features.length && ["Feature walkthrough", features.slice(0, 3).join(" · ")],
    routeLines.length && ["API source", routeLines.slice(0, 3).join(" · ")],
    spec.configKeys.length && ["Configuration", spec.configKeys.map(md).join(", ")],
    spec.features.some(item => ["GitHub Actions", "Docker"].includes(item.name)) && ["Build and delivery", spec.features.filter(item => ["GitHub Actions", "Docker"].includes(item.name)).map(item => md(item.evidence)).join(", ")],
    spec.features.find(item => item.name === "Tests") && ["Tests", md(spec.features.find(item => item.name === "Tests").evidence)],
  ].filter(Boolean);
  const evidenceScenes = [
    ["Repository metadata", `${metrics} · ${md(spec.branch)}`],
    ["File inventory", `${spec.pathCount} observed files${spec.complete ? "" : " in the partial tree"}`],
    ["Structure", spec.structure.slice(0, 5).map(md).join(" · ") || md(spec.branch)],
    ["Source evidence", spec.scrapedFiles.slice(0, 5).map(md).join(" · ") || `No file contents verified for tree ${md(spec.treeSha)}.`],
    ["README evidence", spec.readme ? md(spec.readme.path) : "The scanned tree yielded no displayed README."],
    ["Setup evidence", spec.install ? spec.install.evidence.map(md).join(", ") : "The scanned tree yielded no recognized installation source."],
    ["GitHub activity", spec.pushedAt ? `Last push recorded by GitHub · ${md(spec.pushedAt)}` : md(spec.branch)],
    ["Discovery", spec.topics.length ? spec.topics.map(md).join(" · ") : spec.url],
  ];
  const demo = Object.fromEntries([60, 90, 180].map((seconds, index) => {
    const scenes = [["Intro", `${overview} ${metrics}. Show the repository and clone command.`], ...optionalScenes.concat(evidenceScenes).slice(0, [2, 4, 8][index]), ["Outro", `Open ${spec.url} and star the repo if it helps.`]];
    return [seconds, [`# ${seconds}-second demo · ${name}`, ...scenes.map(([title, text], i) => `## ${Math.round(i * seconds / scenes.length)}–${Math.round((i + 1) * seconds / scenes.length)}s · ${title}\n\n${text}`)].join("\n\n")];
  }));
  const highlights = features.slice(0, 3).join(" · ");
  const thread = [
    `${name} · ${overview}`,
    `Repository facts · ${metrics}${spec.dependencies.length ? ` · ${spec.dependencies.length} parsed dependency declarations` : ""}`,
    `Setup · ${setup.join(" → ")}`,
    highlights ? `Features · ${highlights}` : `Source inventory · ${spec.pathCount} observed file paths on ${md(spec.branch)}.`,
    `Structure · ${spec.structure.join(", ").slice(0, 200) || md(spec.branch)}`,
    routeLines.length ? `API sources · ${routeLines.slice(0, 3).join(" · ")}` : `Evidence · ${spec.scrapedFiles.length} files read on ${md(spec.branch)}.`,
    `Explore the code and open a PR at ${spec.url}`,
  ];
  const marketing = [`# ${name} on GitHub`, overview, highlights, shell(setup), "## X thread", ...thread.map((post, i) => `${i + 1}. ${post}`)].filter(Boolean).join("\n\n");
  const slides = [
    ["Cover", overview], ["Problem", `Use the repository description to establish scope for ${name}.`],
    ["Solution", highlights || overview], ["How It Works", spec.entryPoints.slice(0, 3).map(md).join(" · ") || md(spec.branch)],
    ["Demo", setup.join(" → ")], ["Features", highlights || `${spec.pathCount} observed files.`],
    ["Proof", [metrics, ...spec.topics.map(md)].join(" · ")], ["Use Cases", overview],
    ["Roadmap", `Discuss proposed work in ${spec.url}/issues.`], ["Why Now", spec.pushedAt ? `Last GitHub push: ${md(spec.pushedAt)}.` : `Review activity on ${md(spec.branch)}.`],
    ["Ask", spec.stars > 100 ? `Contribute at ${spec.url}.` : `Star ${spec.url} and propose changes in a PR.`], ["Thank You", spec.url],
  ].map(([title, notes], i) => `## ${i + 1}. ${title}\n\n${notes}\n\nSpeaker notes: ${notes}`).join("\n\n");
  const youtube = ["Full Tutorial", "I Rebuilt My App", "Honest Review"].map(archetype => {
    const tags = [name, md(spec.projectType?.value), md(spec.language), ...spec.topics.slice(0, 5).map(md), ...(spec.license ? ["open source"] : []), "tutorial"].filter(Boolean);
    const chapters = [...demo[180].matchAll(/^## (\d+)–\d+s · (.*)$/gm)].map(([, start, title]) => {
      const seconds = Number(start);
      return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} ${title}`;
    });
    return [`# ${archetype} · ${name}`, overview, `Thumbnail: ${spec.run?.value ?? name}`, `Tags: ${tags.join(", ")}`, "## Planned chapters for the 180-second cut", list(chapters)].join("\n\n");
  }).join("\n\n");
  return { readme, demo, marketing, slides, youtube };
}
