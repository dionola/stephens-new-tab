export type Note = {
  id: string;
  title: string;
  folder: string;
  modified: string;
  snippet?: string;
  locked?: boolean;
};

export type Response = { notes: Note[]; folders: { name: string; count: number }[]; total: number };

export type Data = {
  mode: "recent" | "pinned";
  pinnedId: string | null;
  pinnedTitle: string;
  folder: string; // "" = all
  max: number;
  showSnippets: boolean;
  showCapture: boolean;
};

export const defaultData: Data = {
  mode: "recent",
  pinnedId: null,
  pinnedTitle: "",
  folder: "",
  max: 4,
  showSnippets: true,
  showCapture: true,
};
