import type { ComponentType } from "react";
import type { ReactPaginateProps } from "react-paginate";
// @ts-expect-error The package declares its public entry, not its UMD file.
import packageDefault from "react-paginate/dist/react-paginate.js";

type PaginationComponent = ComponentType<ReactPaginateProps>;
const entry = packageDefault as
  PaginationComponent | { default: PaginationComponent };
export default { default: typeof entry === "function" ? entry : entry.default };
