"use client";

import { useState, useSyncExternalStore } from "react";
import type { ExtractResult, SavedItem } from "@/lib/types";
import { addNote, clearAll, deleteNote, getServerSnapshot, getSnapshot, subscribe, toggleDone } from "@/lib/store";
import { VIEWS, countFor, daysUntil, filterAndSort, status, topThree, type View } from "@/lib/organise";
import { whatsappUpdate } from "@/lib/whatsapp";

function localToday() {
  return new Date().toLocaleDateString("en-CA");
}

function subscribeToNothing() {
  return () => {};
}

function dueLabel(item: SavedItem, today: string) {
  if (!item.dueDate) return "No date";
  const days = daysUntil(item.dueDate, today);
  if (item.done) return `Due ${item.dueDate}`;
  if (days < 0) return `Overdue by ${-days} day${days === -1 ? "" : "s"}`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days (${item.dueDate})`;
}

const statusStyles: Record<string, string> = {
  overdue: "border-l-red-500",
  soon: "border-l-amber-500",
  later: "border-l-emerald-500",
  nodate: "border-l-zinc-400",
  done: "border-l-zinc-300 opacity-60",
};

export default function Home() {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [notes, setNotes] = useState("");
  const [latest, setLatest] = useState<ExtractResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<View>("all");
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);

  const today = useSyncExternalStore(subscribeToNothing, localToday, () => "");
  const noteTitles = new Map(data.notes.map((note) => [note.id, note.title]));
  const visibleItems = filterAndSort(data.items, view, today);
  const focus = topThree(data.items, today);

  async function copyUpdate(noteId: string) {
    const note = data.notes.find((n) => n.id === noteId);
    if (!note) return;
    const text = whatsappUpdate(note, data.items.filter((item) => item.noteId === noteId));
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNoteId(noteId);
      setTimeout(() => setCopiedNoteId(null), 2000);
    } catch {
      setError("Could not copy to the clipboard. Please try again.");
    }
  }

  async function handleExtract() {
    setLoading(true);
    setError(null);
    setLatest(null);

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, today }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      addNote(result);
      setLatest(result);
      setNotes("");
      setView("all");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl p-6 sm:p-10">
      <h1 className="text-3xl font-bold">AI Organiser</h1>
      <p className="mt-1 text-zinc-500">Paste messy notes. Keep every action item in one place.</p>

      <textarea
        className="mt-6 h-44 w-full rounded-lg border border-zinc-300 p-3 dark:border-zinc-700 dark:bg-zinc-900"
        placeholder="Paste meeting notes, a voice-note transcript or any messy text..."
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <button
        className="mt-3 rounded-lg bg-black px-5 py-2 font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        onClick={handleExtract}
        disabled={loading || notes.trim().length === 0}
      >
        {loading ? "Reading your notes..." : "Make sense of my notes"}
      </button>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      {latest && (
        <section className="mt-6 rounded-lg bg-zinc-100 p-4 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500">Just added</p>
          <h2 className="text-lg font-semibold">{latest.title}</h2>
          <p className="mt-1 text-zinc-700 dark:text-zinc-300">{latest.summary}</p>
          <p className="mt-2 text-sm text-zinc-500">
            {latest.actionItems.length} action item{latest.actionItems.length === 1 ? "" : "s"} added to your list.
          </p>
        </section>
      )}

      {focus.length > 0 && (
        <section className="mt-10 rounded-xl border-2 border-black p-4 dark:border-white">
          <h2 className="text-xl font-semibold">Today&rsquo;s Top 3</h2>
          <p className="text-sm text-zinc-500">What matters most right now: overdue tasks first, then this week’s tasks with your own first, then everything else.</p>
          <ol className="mt-3 space-y-2">
            {focus.map((item, index) => (
              <li key={item.id} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black text-sm font-bold text-white dark:bg-white dark:text-black">
                  {index + 1}
                </span>
                <div className="flex-1">
                  <p className="font-medium">{item.task}</p>
                  <p className="text-sm text-zinc-500">
                    {item.owner ?? "Unassigned"} · {dueLabel(item, today)}
                  </p>
                </div>
                <button className="text-sm underline" onClick={() => toggleDone(item.id)}>
                  Done
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold">My action items</h2>

        <div className="mt-3 flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              onClick={() => setView(v.id)}
              className={`rounded-full px-3 py-1 text-sm ${
                view === v.id ? "bg-black text-white dark:bg-white dark:text-black" : "bg-zinc-100 dark:bg-zinc-800"
              }`}
            >
              {v.label} ({countFor(data.items, v.id, today)})
            </button>
          ))}
        </div>

        {visibleItems.length === 0 && (
          <p className="mt-4 text-zinc-500">
            {data.items.length === 0 ? "No action items yet. Paste some notes to get started." : "Nothing here."}
          </p>
        )}

        <ul className="mt-4 space-y-2">
          {visibleItems.map((item) => (
            <li
              key={item.id}
              className={`flex gap-3 rounded-lg border border-l-4 border-zinc-200 p-3 dark:border-zinc-800 ${statusStyles[status(item, today)]}`}
            >
              <input type="checkbox" className="mt-1 h-4 w-4" checked={item.done} onChange={() => toggleDone(item.id)} />
              <div className="flex-1">
                <p className={`font-medium ${item.done ? "line-through" : ""}`}>{item.task}</p>
                <p className="mt-1 text-sm text-zinc-500">
                  {item.owner ?? "Unassigned"} · {dueLabel(item, today)} · from &ldquo;{noteTitles.get(item.noteId) ?? "Deleted note"}&rdquo;
                </p>
                {item.needsClarification && !item.done && (
                  <p className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-800">Needs clarifying: {item.needsClarification}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {data.notes.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">My notes ({data.notes.length})</h2>
          <ul className="mt-3 space-y-2">
            {data.notes.map((note) => (
              <li key={note.id} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{note.title}</p>
                    <p className="text-xs text-zinc-500">{new Date(note.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex shrink-0 gap-3">
                    <button className="text-sm text-emerald-700 dark:text-emerald-400" onClick={() => copyUpdate(note.id)}>
                      {copiedNoteId === note.id ? "Copied!" : "Copy as WhatsApp update"}
                    </button>
                    <button className="text-sm text-red-600" onClick={() => deleteNote(note.id)}>
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">{note.summary}</p>
              </li>
            ))}
          </ul>
          <button
            className="mt-4 text-sm text-zinc-500 underline"
            onClick={() => {
              if (confirmClear) {
                clearAll();
                setConfirmClear(false);
              } else {
                setConfirmClear(true);
              }
            }}
          >
            {confirmClear ? "Click again to delete everything" : "Clear all notes and items"}
          </button>
        </section>
      )}
    </main>
  );
}