import type { ExtractResult, OrganiserData } from "@/lib/types";

const KEY = "ai-organiser-data";
const EMPTY: OrganiserData = { notes: [], items: [] };
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedData: OrganiserData = EMPTY;

function read(): OrganiserData {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedData = raw ? (JSON.parse(raw) as OrganiserData) : EMPTY;
    } catch {
      cachedData = EMPTY;
    }
  }
  return cachedData;
}

function write(data: OrganiserData) {
  localStorage.setItem(KEY, JSON.stringify(data));
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const getSnapshot = read;
export const getServerSnapshot = () => EMPTY;

export function addNote(result: ExtractResult) {
  const data = read();
  const noteId = crypto.randomUUID();
  write({
    notes: [{ id: noteId, title: result.title, summary: result.summary, createdAt: new Date().toISOString() }, ...data.notes],
    items: [...result.actionItems.map((item) => ({ ...item, id: crypto.randomUUID(), noteId, done: false })), ...data.items],
  });
}

export function toggleDone(itemId: string) {
  const data = read();
  write({ ...data, items: data.items.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)) });
}

export function deleteNote(noteId: string) {
  const data = read();
  write({ notes: data.notes.filter((note) => note.id !== noteId), items: data.items.filter((item) => item.noteId !== noteId) });
}

export function clearAll() {
  write(EMPTY);
}