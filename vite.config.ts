import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { templateCompilerOptions } from '@tresjs/core'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue({
      ...templateCompilerOptions
    })
  ],
  resolve: {
    alias: {
      '@web-sonify/core': fileURLToPath(new URL('./lib/web-sonifier/packages/core/src/index.js', import.meta.url)),
      '@web-sonifier/core': fileURLToPath(new URL('./lib/web-sonifier/packages/core/src/index.js', import.meta.url)),
      '@web-sonify/tone': fileURLToPath(new URL('./lib/web-sonifier/packages/tone/src/ToneSonifier.js', import.meta.url)),
      '@web-sonify/geiger': fileURLToPath(new URL('./lib/web-sonifier/packages/geiger/src/GeigerSonifier.js', import.meta.url)),
      '@web-sonify/purr': fileURLToPath(new URL('./lib/web-sonifier/packages/purr/src/PurrSonifier.js', import.meta.url)),
      '@web-sonify/engine': fileURLToPath(new URL('./lib/web-sonifier/packages/engine/src/EngineSonifier.js', import.meta.url)),
      '@web-sonify/liquid': fileURLToPath(new URL('./lib/web-sonifier/packages/liquid/src/LiquidSonifier.js', import.meta.url)),
      '@web-sonify/mallet': fileURLToPath(new URL('./lib/web-sonifier/packages/mallet/src/MalletSonifier.js', import.meta.url)),
      '@web-sonify/drone': fileURLToPath(new URL('./lib/web-sonifier/packages/drone-sonifier/src/DroneSonifier.js', import.meta.url)),
      '@web-sonify/vosc': fileURLToPath(new URL('./lib/web-sonifier/packages/vosc/src/index.js', import.meta.url)),
    }
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        secure: false
      }
    }
  }
})
