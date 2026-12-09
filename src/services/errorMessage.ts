import axios from "axios";

export function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401 || error.response?.status === 403) {
      return "Access denied. Check your NoteHub token in .env.local.";
    }
    const body: unknown = error.response?.data;
    if (
      body &&
      typeof body === "object" &&
      "message" in body &&
      typeof body.message === "string"
    ) {
      return body.message;
    }
    return fallback;
  }
  return error instanceof Error ? error.message : fallback;
}
