# T-201 案件與查單

Codex A · feat/tickets · 基準 56cffc0。改動 app/features/tickets/TicketsPanel.vue、app/features/tickets/useTickets.ts、tests/tickets/tickets.test.ts 及本交接檔。

表單依共用 Zod 契約檢核，成功後才清空。查單靠請求序號忽略舊回應，失敗可獨立重查。整合層須處理 created、selected、retryList、選案後明細焦點，返回目標為 #ticket-list。假設 Gateway 依合約以 Result 回報失敗。

- pnpm install --offline --frozen-lockfile 成功，沿用本機快取。
- pnpm exec vitest run tests/tickets 通過 6 項，含連點防護、資料格式、查無訂單、重試及跨案延遲。
- pnpm lint、pnpm typecheck 通過。

此分支以替身測試 composable，未在瀏覽器檢查手機與桌機鍵盤流程。待 T-204 串接共用 Gateway 並確認整體流程。
