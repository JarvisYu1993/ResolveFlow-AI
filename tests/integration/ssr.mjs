import assert from 'node:assert/strict'
import '../../.output/server/index.mjs'

const response = await globalThis.$fetch.raw('/', { responseType: 'text' })
assert.equal(response.status, 200)
const body = response._data.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
for (const label of ['案件工作台', '客服案件', '尚未選取案件', '正在載入案件', '基礎版預覽']) {
  assert.ok(body.includes(label), `首頁缺少「${label}」`)
}
console.log('SSR / 200 · 5 labels OK')
