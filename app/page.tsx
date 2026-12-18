"use client";

import { useState } from "react";
import type { ExtractResult } from "@/lib/types";

export default function Home() {
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleExtract() {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes, today: new Date().toISOString().slice(0, 10) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl p-6 sm:p-10">
      <h1 className="text-3xl font-bold">AI Organiser</h1>
      <p className="mt-1 text-zinc-500">Paste messy notes. Get a summary and a clear list of action items.</p>

      <textarea
        className="mt-6 h-56 w-full rounded-lg border border-zinc-300 p-3 dark:border-zinc-700 dark:bg-zinc-900"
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

      {result && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">{result.title}</h2>
          <p className="mt-2 text-zinc-700 dark:text-zinc-300">{result.summary}</p>

          <h3 className="mt-6 font-semibold">Action items ({result.actionItems.length})</h3>
          {result.actionItems.length === 0 && <p className="mt-2 text-zinc-500">No action items found in these notes.</p>}
          <ul className="mt-2 space-y-2">
            {result.actionItems.map((item, index) => (
              <li key={index} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <p className="font-medium">{item.task}</p>
                <p className="mt-1 text-sm text-zinc-500">
                  Owner: {item.owner ?? "Unassigned"} · Due: {item.dueDate ?? "No date"}
                </p>
                {item.needsClarification && (
                  <p className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-800">Needs clarifying: {item.needsClarification}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}