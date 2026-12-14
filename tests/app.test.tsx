import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/components/App/App";
import {
  createNote,
  deleteNote,
  fetchNotes,
} from "../src/services/noteService";
import type { Note } from "../src/types/note";

vi.mock("../src/services/noteService", () => ({
  fetchNotes: vi.fn(),
  createNote: vi.fn(),
  deleteNote: vi.fn(),
}));

function fixture(id: string, title: string): Note {
  return {
    id,
    title,
    content: "Note content",
    tag: "Work",
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-12-01T10:00:00Z",
  };
}

function openApp() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("NoteHub", () => {
  it("reads the first page, changes page, then debounces a search and resets to page 1", async () => {
    vi.mocked(fetchNotes).mockImplementation(async ({ page, search }) => ({
      notes: [fixture("1", search ? "Filtered note" : `Page ${page} note`)],
      totalPages: search ? 1 : 2,
    }));
    const user = openApp();
    expect(await screen.findByText("Page 1 note")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Next page"));
    expect(await screen.findByText("Page 2 note")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "project" },
    });
    expect(fetchNotes).toHaveBeenCalledTimes(2);
    expect(await screen.findByText("Filtered note")).toBeInTheDocument();
    expect(fetchNotes).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, perPage: 12, search: "project" }),
    );
    expect(screen.queryByLabelText("Next page")).not.toBeInTheDocument();
  });

  it("validates, creates and refetches; then deletes and refreshes the empty state", async () => {
    let notes: Note[] = [];
    vi.mocked(fetchNotes).mockImplementation(async () => ({
      notes,
      totalPages: 1,
    }));
    vi.mocked(createNote).mockImplementation(async (note) => {
      const created = { ...fixture("18", note.title), ...note };
      notes = [created];
      return created;
    });
    vi.mocked(deleteNote).mockImplementation(async () => {
      const deleted = notes[0];
      notes = [];
      return deleted;
    });
    const user = openApp();
    expect(await screen.findByText("No notes found.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Create note +" }));
    const dialog = screen.getByRole("dialog", { name: "Create note" });
    await user.click(
      within(dialog).getByRole("button", { name: "Create note" }),
    );
    expect(
      await within(dialog).findByText("Title is required"),
    ).toBeInTheDocument();
    expect(createNote).not.toHaveBeenCalled();
    await user.type(
      within(dialog).getByLabelText("Title"),
      "  Meeting plans  ",
    );
    await user.type(
      within(dialog).getByLabelText("Content"),
      "Plan the agenda.",
    );
    await user.selectOptions(within(dialog).getByLabelText("Tag"), "Meeting");
    await user.click(
      within(dialog).getByRole("button", { name: "Create note" }),
    );
    expect(await screen.findByText("Meeting plans")).toBeInTheDocument();
    expect(createNote).toHaveBeenCalledWith(
      { title: "Meeting plans", content: "Plan the agenda.", tag: "Meeting" },
      expect.anything(),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("No notes found.")).toBeInTheDocument();
    expect(deleteNote).toHaveBeenCalledWith("18", expect.anything());
  });

  it("returns to the remaining page when deletion removes the last page", async () => {
    const first = fixture("p1", "First page note");
    const last = fixture("p2", "Last page note");
    let removed = false;
    vi.mocked(fetchNotes).mockImplementation(async ({ page }) => ({
      notes: page === 1 ? [first] : removed ? [] : [last],
      totalPages: removed ? 1 : 2,
    }));
    vi.mocked(deleteNote).mockImplementation(async () => {
      removed = true;
      return last;
    });

    const user = openApp();
    await screen.findByText("First page note");
    await user.click(screen.getByLabelText("Next page"));
    await screen.findByText("Last page note");
    await user.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("First page note")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByLabelText("Next page")).not.toBeInTheDocument(),
    );
  });

  it("keeps the form open on a failed create and the note visible on a failed delete", async () => {
    vi.mocked(fetchNotes).mockResolvedValue({
      notes: [fixture("1", "Keep this note")],
      totalPages: 1,
    });
    vi.mocked(createNote).mockRejectedValue(new Error("Could not save now"));
    vi.mocked(deleteNote).mockRejectedValue(new Error("Could not delete now"));
    const user = openApp();
    await screen.findByText("Keep this note");
    await user.click(screen.getByRole("button", { name: "Create note +" }));
    const dialog = screen.getByRole("dialog", { name: "Create note" });
    await user.type(within(dialog).getByLabelText("Title"), "Unsaved title");
    await user.click(
      within(dialog).getByRole("button", { name: "Create note" }),
    );
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Could not save now",
    );
    expect(within(dialog).getByLabelText("Title")).toHaveValue("Unsaved title");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not delete now",
    );
    expect(screen.getByText("Keep this note")).toBeInTheDocument();
  });

  it("closes the portal with Escape, restores body scroll and focuses the trigger", async () => {
    vi.mocked(fetchNotes).mockResolvedValue({ notes: [], totalPages: 0 });
    const user = openApp();
    const trigger = screen.getByRole("button", { name: "Create note +" });
    await user.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(document.body.style.overflow).toBe("");
    expect(trigger).toHaveFocus();
  });

  it("shows fetch errors without suggesting that notes are empty", async () => {
    vi.mocked(fetchNotes).mockRejectedValue(new Error("No connection"));
    openApp();
    expect(await screen.findByRole("alert")).toHaveTextContent("No connection");
    expect(screen.queryByText("No notes found.")).not.toBeInTheDocument();
  });
});
