# ResolveFlow AI · Phase 2

繁體中文電商售後案件工作台。所有資料均為虛構，規則式建議只在本機產生。沒有後端、真實 AI、付款、退款或自動傳訊。每次重新整理都會清空案件、編輯紀錄和錯誤模式的計數。

## 啟動

已測環境為 Node 24.24.0、pnpm 10.23.0。若使用 nvm，先切換到 Node 24。無需憑證或 .env。在含 package.json 的專案根目錄執行：

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1
```

開啟終端顯示的網址。測試使用 pnpm check，依序跑 lint、typecheck、test、test:ssr 和 build。test:ssr 使用 node-listener 在同一程序檢查首頁 200 與五項文字，最後以預設設定重新建置。pnpm.overrides 保留 Phase 1 離線安裝所需的三個版本鎖定。

## 兩分鐘操作

1. 點「物流」帶入 DEMO-001 和「我的包裹在哪」，再按「查詢訂單並建立案件」。查單結果應為已出貨。
2. 點「產生建議」。核對 P-SHIP 的內文及草稿，修改最終回覆。切換案件再切回可保留編輯，必須重新確認。
3. 勾選「已核對內容」後按「確認完成」。查看唯讀紀錄和台北時間。只寫入記憶體，不發訊息。
4. 分別試用「取消」與「退貨」核對 P-CANCEL、P-RETURN。將問題改成「我想補開發票」可走人工撰寫。輸入 DEMO-999 會顯示查無訂單，修正後才建案。

## 可重現異常

在工作台首頁網址末尾加上以下查詢參數後重新載入，每次只用一種。每次載入都從空清單開始。

| 參數 | 操作 | 預期 |
|---|---|---|
| ?demo=list | 開啟首頁 | 初次清單 503，重新載入按鈕可恢復 |
| ?demo=create | 建案 | 第一次失敗，保留表單，重試後只建立一筆 |
| ?demo=order | 已建立後查單 | 明細初次失敗，可獨立重查 |
| ?demo=reply | 點產生建議 | 第一次失敗，重試顯示政策 |
| ?demo=resolve | 編輯後確認 | 初次失敗保留文字，重試後完成 |
| ?demo=missing-policy | 物流範例 | 缺少政策，需人工撰寫 |
| ?demo=slow | 切換兩個案件 | 每個請求延遲 1.6 秒，結果只更新原案 |

## 架構與交接

app/pages/index.vue 組合功能模組並管理選案；Pinia 保存案件快照，拒絕已完成案件倒退。編輯、確認與請求狀態在功能模組依案件隔離。shared/contracts 定義 Zod schema、Result 和五個非同步方法。app/services/gateway.ts 是替換 HTTP adapter 的位置。Mock 服務每次請求在延遲後同步檢查狀態及寫入，只適用於單一瀏覽器實例。正式版本需由伺服器處理授權、併發及資料隔離。

[協作規範](AGENTS.md) · [任務與驗收](docs/TASKS.md) · [合約](docs/CONTRACTS.md) · [協作紀錄](docs/AI-LOG.md)

Phase 2 已確認（2583408）。Chrome 本機開啟、真實瀏覽器水合、1440px／390px 鍵盤與版面、完整資安驗收仍待驗證。建置出現 css.devSourcemap 棄用警告。

各階段驗證請見 [階段驗證紀錄](docs/PHASE-VERIFICATION.md)。
