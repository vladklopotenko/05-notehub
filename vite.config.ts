import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Keep the reviewer-required nested default stable across Vite's
// development optimizer and production CommonJS bundler.
export const paginateInterop = {
  find: /^react-paginate$/,
  replacement: fileURLToPath(
    new URL("./src/vendor/reactPaginateInterop.ts", import.meta.url),
  ),
};

export default defineConfig({
  plugins: [react()],
  resolve: { alias: [paginateInterop] },
});
