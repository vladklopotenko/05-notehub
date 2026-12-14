import { useCallback, useEffect, useState } from "react";
import {
  keepPreviousData,
  useQuery,
  useIsMutating,
} from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { fetchNotes } from "../../services/noteService";
import { errorMessage } from "../../services/errorMessage";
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
  const isCreating = useIsMutating({ mutationKey: ["notes", "create"] }) > 0;
  const { page, search } = filters;

  const notesQuery = useQuery({
    queryKey: ["notes", search, page, perPage],
    queryFn: ({ signal }) => fetchNotes({ search, page, perPage, signal }),
    placeholderData: keepPreviousData,
  });
  const list = notesQuery.data?.notes ?? [];
  const pageCount = notesQuery.data?.totalPages ?? 0;

  // A deletion can remove the final page of the current result set.
  useEffect(() => {
    if (!notesQuery.isSuccess || notesQuery.isPlaceholderData) return;
    const lastPage = Math.max(1, pageCount);
    if (page > lastPage) {
      setFilters((current) =>
        current.page === page && current.search === search
          ? { ...current, page: lastPage }
          : current,
      );
    }
  }, [
    notesQuery.isSuccess,
    notesQuery.isPlaceholderData,
    page,
    pageCount,
    search,
  ]);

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

  const closeForm = useCallback(() => setShowForm(false), []);
  const dismissForm = useCallback(() => {
    if (!isCreating) closeForm();
  }, [closeForm, isCreating]);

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
      {notesQuery.isSuccess &&
        !notesQuery.isPlaceholderData &&
        list.length === 0 && <p>No notes found.</p>}
      {list.length > 0 && <NoteList notes={list} />}
      {showForm && (
        <Modal titleId="create-note-heading" onClose={dismissForm}>
          <h2 id="create-note-heading">Create note</h2>
          <NoteForm onClose={closeForm} />
        </Modal>
      )}
    </main>
  );
}
