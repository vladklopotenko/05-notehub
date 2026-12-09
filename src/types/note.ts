export const noteTags = [
  "Todo",
  "Work",
  "Personal",
  "Meeting",
  "Shopping",
] as const;
export type NoteTag = (typeof noteTags)[number];

export interface NewNote {
  title: string;
  content: string;
  tag: NoteTag;
}

export interface Note extends NewNote {
  id: string;
  createdAt: string;
  updatedAt: string;
}
