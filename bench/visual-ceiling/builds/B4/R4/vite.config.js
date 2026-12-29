import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

const packages = [
  'react',
  'react-dom',
  'scheduler',
  '@fontsource-variable/inter',
  '@fontsource-variable/newsreader',
  '@fontsource/caveat',
]

export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    rolldownOptions: { output: { format: 'iife' } },
  },
  plugins: [
    {
      name: 'offline-deck',
      // A classic deferred bundle also works when index.html is opened from disk.
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html
            .replace('<script type="module" crossorigin', '<script defer')
            .replace('rel="stylesheet" crossorigin', 'rel="stylesheet"')
        },
      },
      generateBundle() {
        const source = packages
          .map((name) => name + '\n' + readFileSync(`node_modules/${name}/LICENSE`, 'utf8'))
          .join('\n\n')
        this.emitFile({ type: 'asset', fileName: 'licences.txt', source })
      },
    },
  ],
})
