import axios from "axios";
import type { AxiosRequestConfig } from "axios";
import type { NewNote, Note } from "../types/note";

export interface FetchNotesResponse {
  notes: Note[];
  totalPages: number;
}

export interface FetchNotesParams {
  page: number;
  perPage: number;
  search?: string;
  signal?: AbortSignal;
}

const api = axios.create({
  baseURL: "https://notehub-public.goit.study/api",
  timeout: 12_000,
});

function authorization(): AxiosRequestConfig {
  const token = import.meta.env.VITE_NOTEHUB_TOKEN?.trim();
  if (!token) {
    throw new Error(
      "Set VITE_NOTEHUB_TOKEN in .env.local and restart the app.",
    );
  }
  return { headers: { Authorization: `Bearer ${token}` } };
}

export async function fetchNotes({
  page,
  perPage,
  search,
  signal,
}: FetchNotesParams): Promise<FetchNotesResponse> {
  const response = await api.get<FetchNotesResponse>("/notes", {
    ...authorization(),
    signal,
    params: {
      page,
      perPage,
      ...(search?.trim() ? { search: search.trim() } : {}),
    },
  });
  return response.data;
}

export async function createNote(note: NewNote): Promise<Note> {
  const response = await api.post<Note>("/notes", note, authorization());
  return response.data;
}

export async function deleteNote(id: Note["id"]): Promise<Note> {
  const response = await api.delete<Note>(
    `/notes/${encodeURIComponent(id)}`,
    authorization(),
  );
  return response.data;
}
