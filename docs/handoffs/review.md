# T-203 人工審核

feat/review · 基準 56cffc0 · Agent C（Codex）

- app/features/review/ReviewPanel.vue 提供編輯、勾選、確認完成、失敗重試及台北時間唯讀紀錄。僅透過注入的 resolveTicket 更新模擬資料。
- app/features/review/useReview.ts 使用案件 ID 分離草稿、送出鎖與錯誤。改字或切案須重新確認。成功發出 resolved，衝突發出 conflict。
- tests/review/review.test.ts 涵蓋邊界、連點、切換、延遲、重試、衝突。交接檔為 docs/handoffs/review.md。

已執行 pnpm install --offline --frozen-lockfile、pnpm exec vitest run tests/review（6/6）、pnpm lint、pnpm typecheck，均通過。

整合時需維持 ReviewPanel 實例，勿以 ticket.id 重掛載整個元件。父層依事件內的案件 ID 更新狀態，衝突後重讀。未測瀏覽器、鍵盤與實際版面。未推送或部署。
