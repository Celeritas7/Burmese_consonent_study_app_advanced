import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  base: '/Burmese_study_app_advanced/',
  build: { rollupOptions: { input: {
    main: fileURLToPath(new URL('./index.html',import.meta.url)),
    signin: fileURLToPath(new URL('./technical-connect.html',import.meta.url)),
  } } },
})
