import { defineConfig } from 'vite'

// Keep the report portable, including when opened directly from disk.
export default defineConfig({
  base: './',
  build: { modulePreload: false },
  plugins: [
    {
      name: 'local-report',
      transformIndexHtml(html) {
        return html
          .replace('type="module" crossorigin', 'defer')
          .replace('rel="stylesheet" crossorigin', 'rel="stylesheet"')
      },
    },
  ],
})
