import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  rules: {
    'vue/no-v-html': 'error',
    'no-eval': 'error',
  },
}, {
  files: ['app/**/*.vue', 'app/features/**/*.ts'],
  rules: { 'no-restricted-imports': ['error', { patterns: ['**/mocks/**'] }] },
})
