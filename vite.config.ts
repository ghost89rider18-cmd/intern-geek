import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteStaticCopy } from 'vite-plugin-static-copy'

export default defineConfig({
  plugins: [
    react(),
    viteStaticCopy({
      targets: [{ src: 'manifest.json', dest: '' }]
    })
  ],

  build: {
    minify: false,
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    outDir: 'dist',
    emptyOutDir: true,

    rollupOptions: {
      input: {
        popup: 'index.html',
        contentScript: 'contentScript.ts',
        background: 'background.ts'
      },
      output: {
        entryFileNames: '[name].js'
      }
    }
  }
})
