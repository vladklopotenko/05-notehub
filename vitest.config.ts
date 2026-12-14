import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { paginateInterop } from "./vite.config.ts";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: [paginateInterop] },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
  },
});
