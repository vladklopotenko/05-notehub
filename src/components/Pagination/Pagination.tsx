import type { ComponentType } from "react";
import ReactPaginateModule from "react-paginate";
import type { ReactPaginateProps } from "react-paginate";
import css from "./Pagination.module.css";

type ModuleWithDefault<T> = { default: T };
// Vite 8 can expose the package's CommonJS default as a nested default.
const ReactPaginate =
  (
    ReactPaginateModule as unknown as Partial<
      ModuleWithDefault<ComponentType<ReactPaginateProps>>
    >
  ).default ?? ReactPaginateModule;

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export default function Pagination({
  page,
  pageCount,
  onChange,
}: PaginationProps) {
  return (
    <ReactPaginate
      pageCount={pageCount}
      pageRangeDisplayed={3}
      marginPagesDisplayed={1}
      forcePage={Math.min(page, pageCount) - 1}
      onPageChange={({ selected }: { selected: number }) =>
        onChange(selected + 1)
      }
      containerClassName={css.pagination}
      activeClassName={css.active}
      disabledClassName={css.disabled}
      previousLabel="←"
      nextLabel="→"
      previousAriaLabel="Previous page"
      nextAriaLabel="Next page"
    />
  );
}
