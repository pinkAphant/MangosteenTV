import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { KOLMO_SINGLETON_DEDUPE } from '@pinkaphant/kolmo/vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: [...KOLMO_SINGLETON_DEDUPE],
  },
  server: {
    port: 4448,
    strictPort: true,
  },
  preview: {
    port: 4448,
    strictPort: true,
  },
})
