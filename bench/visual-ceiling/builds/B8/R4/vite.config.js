import { defineConfig } from 'vite'

// Keep the built page usable on file:// as well as a static HTTP server.
export default defineConfig({
  base: './',
  publicDir: 'src/public',
  build: {
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife' } },
  },
  plugins: [
    {
      name: 'offline-entry',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html
            .replace('type="module" crossorigin', 'defer')
            .replace('rel="stylesheet" crossorigin', 'rel="stylesheet"'),
      },
    },
  ],
})
