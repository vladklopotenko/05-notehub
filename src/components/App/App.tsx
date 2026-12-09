import { useCallback, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { createNote, deleteNote, fetchNotes } from "../../services/noteService";
import { errorMessage } from "../../services/errorMessage";
import type { NewNote } from "../../types/note";
import NoteList from "../NoteList/NoteList";
import Modal from "../Modal/Modal";
import NoteForm from "../NoteForm/NoteForm";
import Pagination from "../Pagination/Pagination";
import SearchBox from "../SearchBox/SearchBox";
import css from "./App.module.css";

const perPage = 12;

export default function App() {
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({ search: "", page: 1 });
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();
  const { page, search } = filters;

  const notesQuery = useQuery({
    queryKey: ["notes", search, page, perPage],
    queryFn: ({ signal }) => fetchNotes({ search, page, perPage, signal }),
    placeholderData: keepPreviousData,
  });
  const list = notesQuery.data?.notes ?? [];
  const pageCount = notesQuery.data?.totalPages ?? 0;

  const deleteMutation = useMutation({
    mutationFn: deleteNote,
    onSuccess: async () => {
      if (list.length === 1 && page > 1) {
        setFilters((current) =>
          current.page === page && current.search === search
            ? { ...current, page: page - 1 }
            : current,
        );
      }
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const createMutation = useMutation({
    mutationFn: createNote,
    onSuccess: async () => {
      setShowForm(false);
      await queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });

  const updateSearch = useDebouncedCallback((value: string) => {
    const nextSearch = value.trim();
    setFilters((current) =>
      current.search === nextSearch ? current : { search: nextSearch, page: 1 },
    );
  }, 350);

  function handleSearch(value: string) {
    setSearchInput(value);
    updateSearch(value);
  }

  const createPending = createMutation.isPending;
  const closeForm = useCallback(() => {
    if (!createPending) setShowForm(false);
  }, [createPending]);

  const onCreate = async (note: NewNote) => {
    await createMutation.mutateAsync(note);
  };

  return (
    <main className={css.app}>
      <h1>NoteHub</h1>
      <header className={css.toolbar}>
        <SearchBox value={searchInput} onChange={handleSearch} />
        {pageCount > 1 && (
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={(nextPage) =>
              setFilters((current) => ({ ...current, page: nextPage }))
            }
          />
        )}
        <button
          type="button"
          className={css.button}
          onClick={() => setShowForm(true)}
        >
          Create note +
        </button>
      </header>
      {notesQuery.isPending && <p role="status">Loading notes…</p>}
      {notesQuery.isError && (
        <p role="alert">
          {errorMessage(notesQuery.error, "Could not load notes.")}
        </p>
      )}
      {deleteMutation.isError && (
        <p role="alert">
          {errorMessage(deleteMutation.error, "Could not delete the note.")}
        </p>
      )}
      {notesQuery.isSuccess &&
        !notesQuery.isPlaceholderData &&
        list.length === 0 && <p>No notes found.</p>}
      {list.length > 0 && (
        <NoteList
          notes={list}
          pendingId={
            deleteMutation.isPending ? deleteMutation.variables : undefined
          }
          onDelete={(id) => deleteMutation.mutate(id)}
        />
      )}
      {showForm && (
        <Modal titleId="create-note-heading" onClose={closeForm}>
          <h2 id="create-note-heading">Create note</h2>
          <NoteForm onCancel={closeForm} onCreate={onCreate} />
        </Modal>
      )}
    </main>
  );
}
