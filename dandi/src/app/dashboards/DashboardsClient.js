"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

/**
 * @typedef {{ id: string, name: string, keyPrefix: string, createdAt: string, updatedAt: string, disabled: boolean }} ApiKeyPublic
 */

export default function DashboardsClient() {
  /** @type {[ApiKeyPublic[], React.Dispatch<React.SetStateAction<ApiKeyPublic[]>>]} */
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(/** @type {string | null} */ (null));
  const [createName, setCreateName] = useState("");
  const [creating, setCreating] = useState(false);
  /** @type {[string | null, React.Dispatch<React.SetStateAction<string | null>>]} */
  const [newSecret, setNewSecret] = useState(null);
  const [busyId, setBusyId] = useState(/** @type {string | null} */ (null));

  const refresh = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/keys");
    if (!res.ok) {
      setError("Could not load API keys.");
      setKeys([]);
      return;
    }
    const data = await res.json();
    setKeys(Array.isArray(data.keys) ? data.keys : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        setError(null);
        const res = await fetch("/api/keys");
        if (!res.ok) throw new Error("load failed");
        const data = await res.json();
        if (!cancelled) {
          setKeys(Array.isArray(data.keys) ? data.keys : []);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load API keys.");
          setKeys([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    const name = createName.trim();
    if (!name) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Create failed.");
        return;
      }
      setNewSecret(typeof data.secret === "string" ? data.secret : null);
      setCreateName("");
      await refresh();
    } catch {
      setError("Create failed.");
    } finally {
      setCreating(false);
    }
  }

  /**
   * @param {string} id
   * @param {{ name?: string, disabled?: boolean }} patch
   */
  async function patchKey(id, patch) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/keys/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Update failed.");
        return;
      }
      await refresh();
    } catch {
      setError("Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  /**
   * @param {string} id
   */
  async function removeKey(id) {
    if (!globalThis.confirm?.("Delete this API key? This cannot be undone.")) return;
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/keys/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        setError(typeof data.error === "string" ? data.error : "Delete failed.");
        return;
      }
      await refresh();
    } catch {
      setError("Delete failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-2 border-b border-zinc-200 pb-6 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            API keys
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Create and revoke keys. The full secret is shown only once after creation.
          </p>
        </div>
        <Link
          href="/"
          className="text-sm font-medium text-zinc-700 underline-offset-4 hover:underline dark:text-zinc-300"
        >
          ← Home
        </Link>
      </header>

      {error ? (
        <p
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {newSecret ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
          <p className="text-sm font-medium text-amber-950 dark:text-amber-100">
            Copy this secret now — it will not be shown again.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-white px-3 py-2 font-mono text-xs text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
            {newSecret}
          </pre>
          <button
            type="button"
            className="mt-3 rounded-lg bg-amber-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
            onClick={() => {
              void navigator.clipboard?.writeText(newSecret);
            }}
          >
            Copy to clipboard
          </button>
          <button
            type="button"
            className="ml-2 mt-3 text-sm font-medium text-amber-900 underline-offset-4 hover:underline dark:text-amber-200"
            onClick={() => setNewSecret(null)}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <section className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
          Create key
        </h2>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Label</span>
            <input
              type="text"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder="e.g. Production server"
              maxLength={200}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-600"
            />
          </label>
          <button
            type="submit"
            disabled={creating || !createName.trim()}
            className="h-10 shrink-0 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            {creating ? "Creating…" : "Create key"}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <h2 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Your keys
          </h2>
        </div>
        {loading ? (
          <p className="px-6 py-8 text-sm text-zinc-500">Loading…</p>
        ) : keys.length === 0 ? (
          <p className="px-6 py-8 text-sm text-zinc-500">No keys yet. Create one above.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {keys.map((k) => (
              <KeyRow
                key={k.id}
                k={k}
                busy={busyId === k.id}
                onPatch={patchKey}
                onDelete={removeKey}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/**
 * @param {{
 *   k: ApiKeyPublic,
 *   busy: boolean,
 *   onPatch: (id: string, p: { name?: string, disabled?: boolean }) => void,
 *   onDelete: (id: string) => void,
 * }} props
 */
function KeyRow({ k, busy, onPatch, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(k.name);

  return (
    <li className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        {editing ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              maxLength={200}
              className="min-w-[12rem] rounded-lg border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            <button
              type="button"
              disabled={busy || !editName.trim()}
              className="rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium text-white disabled:opacity-50 dark:bg-zinc-200 dark:text-zinc-900"
              onClick={() => {
                onPatch(k.id, { name: editName.trim() });
                setEditing(false);
              }}
            >
              Save
            </button>
            <button
              type="button"
              className="text-xs font-medium text-zinc-600 underline-offset-2 hover:underline dark:text-zinc-400"
              onClick={() => {
                setEditName(k.name);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <p className="font-medium text-zinc-900 dark:text-zinc-50">{k.name}</p>
            <p className="mt-0.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
              {k.keyPrefix}…
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Created {new Date(k.createdAt).toLocaleString()}
              {k.disabled ? (
                <span className="ml-2 font-medium text-amber-700 dark:text-amber-400">
                  Disabled
                </span>
              ) : null}
            </p>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!editing ? (
          <button
            type="button"
            disabled={busy}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
            onClick={() => {
              setEditName(k.name);
              setEditing(true);
            }}
          >
            Rename
          </button>
        ) : null}
        <button
          type="button"
          disabled={busy}
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-900"
          onClick={() => onPatch(k.id, { disabled: !k.disabled })}
        >
          {k.disabled ? "Enable" : "Disable"}
        </button>
        <button
          type="button"
          disabled={busy}
          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
          onClick={() => onDelete(k.id)}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
