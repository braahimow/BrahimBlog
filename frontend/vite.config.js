import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

const envDir = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '')
  const palette = env.MY_COLOR_PLATE?.split(',').map((color) => color.trim())

  if (
    !palette ||
    palette.length !== 4 ||
    palette.some((color) => !/^#[\da-f]{6}$/i.test(color))
  ) {
    throw new Error('MY_COLOR_PLATE must contain four comma-separated hex colors.')
  }

  return {
    envDir: '..',
    define: {
      'import.meta.env.MY_COLOR_PLATE': JSON.stringify(palette),
    },
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
  }
})
