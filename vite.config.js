import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    allowedHosts: process.env.CODEX_PREVIEW_HOST
      ? [process.env.CODEX_PREVIEW_HOST]
      : [],
  },
})
