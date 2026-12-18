export type ActionItem = {
  task: string;
  owner: string | null;
  dueDate: string | null;
  needsClarification: string | null;
};

export type ExtractResult = {
  title: string;
  summary: string;
  actionItems: ActionItem[];
};

export type SavedNote = {
  id: string;
  title: string;
  summary: string;
  createdAt: string;
};

export type SavedItem = ActionItem & {
  id: string;
  noteId: string;
  done: boolean;
};

export type OrganiserData = {
  notes: SavedNote[];
  items: SavedItem[];
};