import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { globSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'

// Allow only the assets required by the compatibility routes.
const releaseFiles = [
  'favicon.svg', 'apple-touch-icon.png', 'site.webmanifest', 'site-config.js',
  'brand/*', 'fonts/**/*', 'images/projects/**/*', 'images/notes/**/*',
  'assets/hui/site/*', 'assets/hui/standing-v2/peek-frames.webp',
]

export default defineConfig({
  build: { copyPublicDir: false },
  plugins: [react(), tailwindcss(), {
    name: 'published-site-assets',
    apply: 'build',
    generateBundle() {
      for (const entry of globSync(releaseFiles, { cwd: 'public', withFileTypes: true })) {
        if (!entry.isFile() || entry.name === 'README.md' || entry.name.startsWith('.')) continue
        const path = resolve(entry.parentPath, entry.name)
        const fileName = path.slice(resolve('public').length + 1).split(sep).join('/')
        this.emitFile({ type: 'asset', fileName, source: readFileSync(path) })
      }
    },
  }],
})
