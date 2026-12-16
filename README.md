# ResolveFlow AI · Frontend Foundation

Phase 1 提供繁中工作台外框、空清單、共用合約與測試。沒有正式後端、資料庫、AI、支付或對外傳訊。只使用虛構資料，重整後清空。尚未開放建案、產生建議或人工結案。

## 本機啟動

使用 Node 24（已測 24.24.0）及 pnpm 10.23.0。在解壓後含 package.json 的專案根目錄執行以下命令。若使用 nvm，先切換至已安裝的 Node 24。無需 API key 或 .env。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

開啟終端顯示的本機網址。預期先載入案件，再顯示空清單與未選取案件。Ctrl+C 停止。安裝時 postinstall 會產生 Nuxt 型別及 ESLint 配置。沒有網路時需備妥完整 pnpm 快取，安裝加上 --offline。

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## 架構與邊界

- app/pages/index.vue 管理清單讀取與版面組合。app/features 下的三個入口已定義 props 及事件。app/stores/tickets.ts 只保存案件快照與選取 ID。
- shared/contracts/index.ts 定義 Zod schema、Result、TicketGateway 和入口型別。app/plugins/gateway.ts 依應用實例注入，app/services/gateway.ts 是日後換 HTTP adapter 的位置。多一層轉換可讓元件和測試不依賴資料來源。
- app/mocks 內含 DEMO-001 到 DEMO-003 及三條虛構店規。此版 listTickets 回空清單，getOrder 提供固定資料查詢，僅供合約測試。其餘三個方法暫回 CONFLICT，Phase 2 才加入實際模擬行為。沒有查單操作介面。
- 測試可建立 createMockGateway 實例，透過 delayMs 調整延遲，modes 按方法設定 normal、404 或 503-once。參考 tests/shared/foundation.test.ts。此版測試只涵蓋合約、資料和隔離，不能代替完整流程。
- 為使用現有離線快取，pnpm.overrides 鎖定 ansis 4.5.0、devframe 和 @devframes/agentic 1.4.0。升級前需一併檢查相依版本及重新測試。

## 2026-12-17 驗證

macOS、Node 24.24.0、pnpm 10.23.0。乾淨目錄離線 frozen 安裝、lint、typecheck、12 項 Vitest 及預設 build 通過。pnpm 略過 esbuild 和 vue-demi 的依賴安裝腳本，建置有 css.devSourcemap 棄用警告。首次 lint 發現首頁有多個根節點，已修正並重跑。

受限環境無法綁定 127.0.0.1（EPERM），pnpm dev 未成功。以以下方式在同一程序驗證 SSR，回應為 200，五項文字皆存在。這不涵蓋瀏覽器水合、互動及實際裝置。執行後可再用 pnpm build 還原預設輸出。

```sh
NITRO_PRESET=node-listener pnpm build
node --input-type=module <<'JS'
import './.output/server/index.mjs'
const res = await globalThis.$fetch.raw('/', { responseType: 'text' })
if (res.status !== 200) throw Error(String(res.status))
for (const text of ['案件工作台', '客服案件', '尚未選取案件', '正在載入案件', '基礎版預覽']) {
  if (!res._data.includes(text)) throw Error(text)
}
console.log('SSR OK')
JS
```

## 交接

請先讀 [AGENTS.md](AGENTS.md) 和 [任務表](docs/TASKS.md)。本機 chore/foundation 分支的第一筆提交為候選基準，可用 git rev-parse HEAD 取得 SHA。ZIP 僅含原始碼及文件，不含 Git 紀錄、依賴或建置輸出。待使用者明確同意 Phase 2 後才可啟動分工。
