"use client";

import { useState, useSyncExternalStore } from "react";
import { companions, companionUrl } from "../../../lib/shipos/production/companions.mjs";

const key = (id: string) => `shipos.companions.${id}.v1`;
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function CompanionDesk({ id, onStudio }: { id: string; onStudio?: () => void }) {
  const item = companions.find(companion => companion.id === id);
  const defaultAddress = item?.port ? `http://127.0.0.1:${item.port}` : "";
  const [draft, setAddress] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const savedAddress = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key(id)) || defaultAddress; }
    catch { return defaultAddress; }
  }, () => defaultAddress);
  const address = draft ?? savedAddress;

  if (!item) return null;
  let launch: string | null = null;
  try { launch = companionUrl(address); } catch { /* A valid address is required to open the service. */ }

  return <section className="production-studio">
    <div className="production-stack">
      <h2>{item.name}</h2>
      <p>{item.summary}</p>
      <ul className="production-checks">{item.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
      <p>{item.handoff}</p>
    </div>
    <div className="production-stack">
      <h3>Run the full companion</h3>
      <p>Source archive · <code>{item.archive}</code></p>
      {item.run && <p>After installing the companion dependencies, run <code>node scripts/companion.mjs launch {item.id} /path/to/extracted-source</code> from ShipOS.</p>}
      {!item.run && <p>Install the BRAG skill in your agent using the companion’s setup instructions.</p>}
      <form className="production-stack" onSubmit={event => {
        event.preventDefault();
        setError("");
        setStatus("");
        try {
          const normalized = companionUrl(address);
          localStorage.setItem(key(id), normalized);
          setAddress(normalized);
          setStatus("Companion address saved on this device.");
        } catch (problem) {
          setError(problem instanceof Error ? problem.message : "Address could not be saved.");
        }
      }}>
        <label>Companion web address<input type="url" value={address} placeholder="https:// or http://localhost:port" onChange={event => setAddress(event.target.value)} /></label>
        <div className="production-actions">
          <button type="submit">Save address</button>
          {launch && <a href={launch} target="_blank" rel="noopener noreferrer">Open companion ↗</a>}
          {item.source && <a href={item.source} target="_blank" rel="noopener noreferrer">Upstream setup ↗</a>}
          {onStudio && <button type="button" onClick={onStudio}>Open Production Studio</button>}
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </div>
  </section>;
}

export function CompanionLibrary() {
  const [id, setId] = useState(companions[0].id);
  return <div className="production-stack">
    <nav className="production-studio" aria-label="Companion tools">
      <h2>Companion tools</h2>
      <div className="production-actions">{companions.map(item =>
        <button key={item.id} type="button" aria-pressed={id === item.id} onClick={() => setId(item.id)}>{item.name}</button>)}</div>
    </nav>
    <CompanionDesk key={id} id={id} />
  </div>;
}
