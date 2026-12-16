export default defineNuxtConfig({
  compatibilityDate: '2026-07-01',
  modules: ['@nuxt/ui', '@pinia/nuxt', '@nuxt/eslint'],
  css: ['~/assets/css/main.css'],
  typescript: { strict: true },
  ui: { fonts: false, colorMode: false },
  icon: { provider: 'none', clientBundle: { scan: true } },
  devtools: { enabled: false },
  telemetry: false,
  app: { head: { htmlAttrs: { lang: 'zh-Hant' }, title: '案件工作台 | ResolveFlow AI' } },
})
