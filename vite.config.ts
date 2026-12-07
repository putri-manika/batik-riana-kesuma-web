import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@shared': path.resolve(import.meta.dirname, './shared'),
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    // In development the API runs on port 3000 (npm run dev in server/).
    proxy: {'/api': 'http://localhost:3000'},
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {name: 'vendor-icons', test: /node_modules\/@phosphor-icons/},
            {name: 'vendor-ui', test: /node_modules\/@base-ui/},
            {name: 'vendor-react', test: /node_modules\/(?:react|react-dom|react-router|scheduler)\//},
          ],
        },
      },
    },
  },
})
