import type { SavedItem, SavedNote } from "@/lib/types";

function shortDate(dueDate: string) {
  return new Date(`${dueDate}T00:00:00`).toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
}

function line(item: SavedItem) {
  const who = item.owner ?? "Unassigned";
  const when = item.dueDate ? ` (${shortDate(item.dueDate)})` : "";
  return `• ${who}: ${item.task}${when}`;
}

export function whatsappUpdate(note: SavedNote, items: SavedItem[]) {
  const open = items.filter((item) => !item.done);
  const clear = open
    .filter((item) => item.owner && item.dueDate && !item.needsClarification)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
  const unclear = open.filter((item) => !clear.includes(item));
  const done = items.filter((item) => item.done);

  const parts = [`📋 *${note.title}*`, note.summary];
  if (clear.length) parts.push(`*Action items*\n${clear.map(line).join("\n")}`);
  if (unclear.length) parts.push(`⚠️ *Still needs an owner or date*\n${unclear.map(line).join("\n")}`);
  if (done.length) parts.push(`✅ *Done*\n${done.map((item) => `• ${item.task}`).join("\n")}`);
  if (!items.length) parts.push("No action items from this one.");

  return parts.join("\n\n");
}