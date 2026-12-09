"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Anchor, ArrowRight, Search, ChevronLeft, ChevronRight, Globe, PanelRight, Sparkles } from "lucide-react";
import { Icon, type IconGlyph } from "@/ui";

export type WorkspaceMode = {
  id: string;
  label: string;
  icon: IconGlyph;
  hint: string;
  group: "Repository" | "Production" | "Discovery" | "Companions";
};

const palettes = ["Aurora", "Iris", "Ocean"] as const;
const groups = ["Repository", "Production", "Discovery", "Companions"] as const;

export function NovaShell({ modes, active, onSelect, project, children }: {
  modes: WorkspaceMode[];
  active: string;
  onSelect: (id: string) => void;
  project: { url: string; status?: string } | null;
  children: ReactNode;
}) {
  const [palette, setPalette] = useState<(typeof palettes)[number]>("Aurora");
  const [inspector, setInspector] = useState(false);
  const [query, setQuery] = useState("");
  const [repo, setRepo] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const commandInput = useRef<HTMLInputElement>(null);
  const commandButton = useRef<HTMLButtonElement>(null);
  const current = modes.find(mode => mode.id === active);

  function openCommands() {
    setQuery("");
    if (!dialog.current?.open) dialog.current?.showModal();
    commandInput.current?.focus();
  }

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else openCommands();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const choices = modes.filter(mode => `${mode.label} ${mode.group} ${mode.hint}`.toLowerCase().includes(query.trim().toLowerCase()));
  function selectMode(id: string) {
    dialog.current?.close();
    onSelect(id);
  }

  return (
    <main className="nova-shell" data-palette={palette.toLowerCase()}>
      <a className="nova-skip" href="#nova-content">Skip to workflow</a>
      <header className="nova-header">
        <a href="/" className="nova-brand"><span><Anchor aria-hidden="true" size={19} /></span><strong>ShipOS</strong></a>
        <form className="nova-address" action="/repo-kit">
          <Globe aria-hidden="true" size={17} />
          <input name="repo" value={repo} onChange={event => setRepo(event.target.value)} aria-label="GitHub repository URL" placeholder="github.com/owner/repo" required maxLength={180} />
          <button type="submit" className="nova-open" aria-label="Open repository in Launch Kit"><span>Open kit</span><ArrowRight aria-hidden="true" size={16} /></button>
        </form>
        <div className="nova-actions">
          <button ref={commandButton} type="button" onClick={openCommands} title="Find workflow (Ctrl or Command + K)"><Search aria-hidden="true" size={17} /><kbd>Ctrl K</kbd><span className="sr-only">Find workflow</span></button>
          <button type="button" aria-expanded={inspector} aria-controls="nova-inspector" aria-label="Workspace inspector" onClick={() => setInspector(!inspector)}><PanelRight aria-hidden="true" size={18} /></button>
        </div>
      </header>

      <div className="nova-grid" data-inspector={inspector}>
        <aside className="nova-sidebar">
          <nav aria-label="ShipOS workflows">
            <a className="nova-kit" href="/repo-kit"><Sparkles aria-hidden="true" size={16} /> Launch Kit <ArrowRight aria-hidden="true" size={15} /></a>
            {groups.map(group => <section key={group} aria-label={group}>
              <h2>{group}</h2>
              {modes.filter(mode => mode.group === group).map(mode => <button type="button" key={mode.id} aria-current={mode.id === active ? "page" : undefined} onClick={() => selectMode(mode.id)}>
                <Icon icon={mode.icon} size="sm" /><span>{mode.label}</span>
              </button>)}
            </section>)}
          </nav>
          <fieldset className="nova-palettes">
            <legend>Accent</legend>
            {palettes.map(value => <button type="button" key={value} aria-label={value} aria-pressed={palette === value} data-swatch={value.toLowerCase()} onClick={() => setPalette(value)} />)}
          </fieldset>
        </aside>

        <div className="nova-main" id="nova-content" tabIndex={-1}>
          <div className="nova-breadcrumb">
            <button type="button" aria-label="Full Package" onClick={() => selectMode("ship")}><ChevronLeft size={17} aria-hidden="true" /></button>
            <span>{current?.group}</span><ChevronRight size={14} aria-hidden="true" /><strong>{current?.label}</strong>
          </div>
          <div className="nova-workflow">{children}</div>
        </div>

        <aside id="nova-inspector" className="nova-inspector" hidden={!inspector} aria-label="Workspace inspector">
          <h2>Workspace inspector</h2>
          <dl><dt>Workflow</dt><dd>{current?.label}</dd><dt>Output</dt><dd>{current?.hint}</dd>
            {project && <><dt>Repository</dt><dd>{project.url}</dd>{project.status && <><dt>Status</dt><dd>{project.status}</dd></>}</>}
          </dl>
          <a href="https://github.com/CodesbyFebin/Ship-Repo-OS">Open ShipOS on GitHub <ArrowRight aria-hidden="true" size={14} /></a>
        </aside>
      </div>

      <dialog ref={dialog} className="nova-command" aria-labelledby="nova-command-title" onClose={() => commandButton.current?.focus()}>
        <h2 id="nova-command-title">Find a workflow</h2>
        <input ref={commandInput} value={query} onChange={event => setQuery(event.target.value)} aria-label="Filter workflows" placeholder="Search workflows" onKeyDown={event => {
          if (event.key === "Enter" && choices[0]) { event.preventDefault(); selectMode(choices[0].id); }
        }} />
        <div className="nova-command-list">
          {choices.map(mode => <button type="button" key={mode.id} onClick={() => selectMode(mode.id)}><Icon icon={mode.icon} size="sm" /><span>{mode.label}<small>{mode.hint}</small></span></button>)}
          {choices.length === 0 && <p>No workflows match.</p>}
        </div>
        <button className="nova-close" type="button" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </main>
  );
}
