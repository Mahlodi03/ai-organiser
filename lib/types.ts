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