import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    assetsInlineLimit: 70000,
    rollupOptions: { output: { format: 'iife' } }
  },
  plugins: [{
    // A single classic script also lets the built handbook open from disk.
    name: 'offline-entry',
    apply: 'build',
    generateBundle() {
      const packages = ['react', 'react-dom', 'scheduler', '@fontsource-variable/dm-sans', '@fontsource/dm-mono']
      const source = packages.map(name => {
        const licence = readFileSync(new URL(`./node_modules/${name}/LICENSE`, import.meta.url), 'utf8')
        return name + '\n\n' + licence
      }).join('\n\n')
      this.emitFile({ type: 'asset', fileName: 'licences.txt', source })
    },
    transformIndexHtml: {
      order: 'post',
      handler: html => html.replace('type="module"', 'defer').replaceAll(' crossorigin', '')
    }
  }]
})
