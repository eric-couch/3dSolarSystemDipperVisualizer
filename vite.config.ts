import { defineConfig } from 'vite'

export default defineConfig({
  base: '/3dSolarSystemDipperVisualizer/',
  server: {
    port: 3000,
    open: true
  },
  build: {
    target: 'esnext',
    outDir: 'dist'
  }
})
