"use client";

import { useState, type FormEvent } from "react";
import { Button, Card } from "@/ui";
import type { scanRepoKit } from "@/lib/shipos/repo-kit.mjs";

type Kit = Awaited<ReturnType<typeof scanRepoKit>>;
const stages = ["Metadata", "Recursive tree", "Source files", "Inference", "Kit"];
const tabs = ["readme", "demo", "marketing", "slides", "youtube"] as const;

export function RepoKitWorkspace({ initialRepo }: { initialRepo: string }) {
  const [repo, setRepo] = useState(initialRepo);
  const [stage, setStage] = useState(-1);
  const [kit, setKit] = useState<Kit | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<(typeof tabs)[number]>("readme");
  const [duration, setDuration] = useState(180);
  const output = kit && (tab === "demo" ? kit.outputs.demo[duration] : kit.outputs[tab]);

  async function build(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setKit(null);
    setStage(-1);
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/repo-kit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo }),
      });
      if (!response.ok || !response.body) throw new Error("The repository scan could not start.");
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      let completed = false;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        pending += value;
        const lines = pending.split("\n");
        pending = lines.pop() ?? "";
        for (const line of lines) {
          const update = JSON.parse(line);
          if (typeof update.stage === "number") setStage(update.stage);
          if (update.result) { setKit(update.result); completed = true; }
          if (update.error) throw new Error(update.error);
        }
      }
      if (!completed) throw new Error("The repository scan ended before the kit was ready.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The repository scan failed.");
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!output) return;
    const url = URL.createObjectURL(new Blob([output], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = tab === "readme" ? "README.md" : `${tab}${tab === "demo" ? `-${duration}s` : ""}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="nova-shell">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <a className="text-primary underline" href="/">ShipOS</a>
      <h1 className="text-display-sm">Repository launch kit</h1>
      <form onSubmit={build} className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-56 flex-1 flex-col gap-2">
          Public GitHub repository
          <input className="rounded-medium border border-outline-variant bg-surface-container p-3" required maxLength={180} placeholder="https://github.com/owner/repo" value={repo} onChange={event => setRepo(event.target.value)} />
        </label>
        <Button type="submit" disabled={busy}>{busy ? "Scanning…" : "Build kit"}</Button>
      </form>
      {(busy || kit || error) && <div aria-live="polite" className="space-y-2">
        <progress className="w-full" aria-label="Repository kit progress" max={stages.length} value={kit ? stages.length : Math.max(0, stage)} />
        <ol className="grid gap-2 sm:grid-cols-5">{stages.map((label, index) => <li key={label}>{label} · {kit || index < stage ? "Done" : index === stage ? error ? "Stopped" : "Working" : "Pending"}</li>)}</ol>
        {error && <p role="alert" className="text-error">{error}</p>}
      </div>}
      {kit && <>
        <Card padding="lg" className="space-y-4">
          <h2 className="text-title-lg">Spec summary</h2>
          <p>{kit.spec.repo} · {kit.spec.branch} · {kit.spec.pathCount} observed files</p>
          {!kit.spec.complete && <p>GitHub returned a truncated tree. Some files and inferred features may be missing.</p>}
          {kit.spec.readme && <p>Existing README · {kit.spec.readme.path}{kit.spec.readme.length !== null ? ` (${kit.spec.readme.length} characters)` : ""}</p>}
          <table className="w-full text-left [&_td]:break-all [&_td]:py-1">
            <thead><tr><th>Field</th><th>Value</th><th>Evidence</th></tr></thead>
            <tbody>{([["Project type", kit.spec.projectType], ["Package manager", kit.spec.packageManager], ["Install", kit.spec.install], ["Run", kit.spec.run]] as const).map(([label, fact]) => (
              <tr key={label}><th scope="row">{label}</th><td>{fact?.value ?? "Unavailable"}</td><td>{fact?.evidence.join(", ") ?? "—"}</td></tr>
            ))}{kit.spec.features.map(feature => <tr key={feature.name}><th scope="row">Feature</th><td>{feature.name}</td><td>{feature.evidence}</td></tr>)}</tbody>
          </table>
          <h3>Scraped files</h3>
          <ul className="flex flex-wrap gap-2">{kit.spec.scrapedFiles.map(path => <li className="break-all rounded-medium bg-surface-container px-2 py-1 font-mono" key={path}>{path}</li>)}</ul>
        </Card>
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap gap-2" aria-label="Kit outputs">
            {tabs.map(value => <Button key={value} variant={tab === value ? "filled" : "outlined"} aria-pressed={tab === value} onClick={() => setTab(value)}>{value === "readme" ? "README" : value === "youtube" ? "YouTube" : value[0].toUpperCase() + value.slice(1)}</Button>)}
          </div>
          {tab === "demo" && <label>Duration <select className="bg-surface-container" value={duration} onChange={event => setDuration(Number(event.target.value))}>
            {[60, 90, 180].map(seconds => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
          </select></label>}
          <pre className="max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-medium bg-surface-container p-4">{output}</pre>
          <Button variant="outlined" onClick={download}>Download Markdown</Button>
        </Card>
      </>}
      </div>
    </main>
  );
}
