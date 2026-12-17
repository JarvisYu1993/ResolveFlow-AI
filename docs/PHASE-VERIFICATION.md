# ResolveFlow AI｜階段驗證紀錄

更新日期 2026-12-17。已確認至 Phase 2。Phase 3 與 Phase 4 尚未啟動。各版測試數為當時的總數，不可累加。

| 階段 | 版本與位置 | 實際結果 | 未驗證項目 |
|---|---|---|---|
| 0 需求與協作規格 | 初版文件，收錄於 0e213dc | 7 檔、10 個相對連結、9 個任務、9 個分工路徑、5 個 Gateway 方法、10 個驗收案例及 5 項風險定義檢查通過 | 市場需求、定價和節省時間仍是假設 |
| 1 前端基礎 | 桌面 main 6734bd9 | 本次重跑 Vue app 型別檢查及 Vitest 12/12 通過。唯讀環境無法寫入 Vitest 快取，測試已無快取完成 | 此位置先前 lint 因無法寫入 .nuxt 中止 |
| 1 基礎強化 | 工作副本 56cffc0 | 乾淨離線安裝、lint、型別、16/16、SSR 200 與建置通過 | 開發伺服器綁定本機連接埠受限 |
| 2 核心流程 | 工作副本 2583408，確認紀錄 3e049de | 本次在 3e049de 重跑 pnpm check，退出碼 0。lint、型別、6 檔 47/47、SSR 200 與 5 個文字檢查、正式建置通過 | 真實瀏覽器與鍵盤驗收未完成。建置有 css.devSourcemap 棄用警告 |
| 3 整合與資安 | 未啟動 | 無正式驗收結果 | AC08–AC10 與 S1–S5，含 1440px／390px、XSS、敏感資料及啟動驗收 |
| 4 面試交付 | 未啟動 | 無交付驗收結果 | 提案、README、AI 與安全紀錄、示範稿 |

## Phase 2 驗收證據

| 案例 | 覆蓋內容 | 證據 |
|---|---|---|
| AC01–02 | 查單、建案、三種政策、無效編號及結案 | [案件](../tests/tickets/tickets.test.ts) · [Gateway](../tests/integration/gateway.test.ts) |
| AC03–04 | 暫時失敗與重試、缺來源、未知意圖轉人工 | [建議](../tests/replies/replies.test.ts) · [Gateway](../tests/integration/gateway.test.ts) |
| AC05–06 | 輸入邊界、確認、重複提交及狀態轉移 | [共用合約](../tests/shared/foundation.test.ts) · [人工審核](../tests/review/review.test.ts) |
| AC07 | 切案保留編輯、遲到的回應不得覆寫已完成案件 | [跨模組](../tests/integration/workspace.test.ts) |
| AC08–10 部分 | [SSR](../tests/integration/ssr.mjs) 與自動化檢查已完成。先前另以 happy-dom 跑過建案、重試、切案與人工結案 | 模擬 DOM 使用替身元件，無法證明瀏覽器版面或安全驗收通過 |

## 在桌面重現

匯入前核對的桌面目錄為 ~/Desktop/ResolveFlow-AI，初始主分支為 6734bd9。桌面初版執行了以下兩項檢查。

```sh
node_modules/.bin/vue-tsc -p .nuxt/tsconfig.app.json --noEmit --incremental false
pnpm exec vitest run --configLoader native --no-cache
```

匯入後在 integration/mvp 使用 Node 24.24.0、pnpm 10.23.0。以下命令可重跑當前完整檢查。結果以當次終端輸出為準。

```sh
git status -sb
git log -1 --oneline
pnpm install --frozen-lockfile
pnpm check
```

後續每階段在此檔追加日期、版本、執行位置、命令、實測數字、未驗項目與使用者確認狀態。詳細規格見 [任務](TASKS.md)、[安全計畫](SECURITY.md)及 [AI 協作紀錄](AI-LOG.md)。
