import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// One self-contained dist/index.html: JS, CSS and fonts inlined, so it opens from file:// with no fetches.
export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile()],
  build: { assetsInlineLimit: 100000000, cssCodeSplit: false, outDir: "dist", emptyOutDir: true },
});
