import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained dist/index.html: scripts, styles and fonts are inlined,
// so the page opens from file:// with no network fetches.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: { assetsInlineLimit: 100000000, cssCodeSplit: false, outDir: 'dist', emptyOutDir: true },
});
