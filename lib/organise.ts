import type { SavedItem } from "@/lib/types";

export type View = "all" | "overdue" | "soon" | "unclear" | "done";

export const VIEWS: { id: View; label: string }[] = [
  { id: "all", label: "To do" },
  { id: "overdue", label: "Overdue" },
  { id: "soon", label: "Due this week" },
  { id: "unclear", label: "Needs clarifying" },
  { id: "done", label: "Done" },
];

export function daysUntil(dueDate: string, today: string) {
  return Math.round((Date.parse(dueDate) - Date.parse(today)) / 86400000);
}

export function status(item: SavedItem, today: string) {
  if (item.done) return "done";
  if (!item.dueDate) return "nodate";
  const days = daysUntil(item.dueDate, today);
  if (days < 0) return "overdue";
  if (days <= 7) return "soon";
  return "later";
}

function rank(item: SavedItem, today: string) {
  const order = { overdue: 0, soon: 1, later: 2, nodate: 3, done: 4 };
  return order[status(item, today)];
}

export function filterAndSort(items: SavedItem[], view: View, today: string) {
  const filtered = items.filter((item) => {
    const s = status(item, today);
    if (view === "done") return item.done;
    if (item.done) return false;
    if (view === "overdue") return s === "overdue";
    if (view === "soon") return s === "soon";
    if (view === "unclear") return item.needsClarification !== null || item.owner === null;
    return true;
  });

  return filtered.sort((a, b) => {
    const byRank = rank(a, today) - rank(b, today);
    if (byRank !== 0) return byRank;
    return (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");
  });
}

export function countFor(items: SavedItem[], view: View, today: string) {
  return filterAndSort(items, view, today).length;
}

export function topThree(items: SavedItem[], today: string) {
  return filterAndSort(items, "all", today)
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const byRank = rank(a.item, today) - rank(b.item, today);
      if (byRank !== 0) return byRank;
      const aMine = a.item.owner === "Me" ? 0 : 1;
      const bMine = b.item.owner === "Me" ? 0 : 1;
      if (aMine !== bMine) return aMine - bMine;
      return a.index - b.index;
    })
    .slice(0, 3)
    .map(({ item }) => item);
}