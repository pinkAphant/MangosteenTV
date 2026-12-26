import { bindings, defineConfig } from 'cf/config'
export default defineConfig({
  worker: {
    name: 'mangosteen-studio',
    compatibilityDate: '2026-12-08',
    entrypoint: './worker.mjs',
    assets: { runWorkerFirst: ['/api/*'] },
    env: { DB: bindings.d1({ id: '83f9991f-3960-4d24-9cf5-adcdcca69ad9' }) },
  },
})
