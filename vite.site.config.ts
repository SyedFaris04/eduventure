import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// The hero scene dresses the game's own hero model (src/world3d/hero/useRig.ts asks for <base>/assets/models/rig.glb):
// serve it in development and copy it into the build, so the site needs no second copy in the repository.
const RIG = 'public/assets/models/rig.glb'
const heroModel: Plugin = {
  name: 'game-hero-model',
  configureServer(server) {
    server.middlewares.use('/eduventure/assets/models/rig.glb', (_req, res) => {
      res.setHeader('Content-Type', 'model/gltf-binary')
      res.end(readFileSync(RIG))
    })
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'assets/models/rig.glb', source: readFileSync(RIG) })
  },
}

// The website at https://syedfaris04.github.io/eduventure/ (the game lives beside it in play/). npm run build:site
export default defineConfig({
  root: 'site',
  base: '/eduventure/',
  plugins: [react(), tailwindcss(), heroModel],
  build: { outDir: '../dist-site', emptyOutDir: true },
  server: { port: 5175 },
  // Its own dependency cache: the game's dev server uses node_modules/.vite, and when both start at once (the browser
  // tests) each re-bundles over the other, so a page the game loads later fails to import.
  cacheDir: '../node_modules/.vite-site',
})
