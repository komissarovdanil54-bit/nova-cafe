import { defineConfig } from 'vite'

export default defineConfig({
  root: '.',
  server: {
    port: 5173,
    open: true,
    hmr: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-runtime', test: /node_modules[\\/]three[\\/]/, maxSize: 380 * 1024, priority: 10 },
          ],
        },
      },
    },
  },
})
