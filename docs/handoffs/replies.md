# T-202 · feat/replies

Codex 代行 Agent B，基準 56cffc0。修改 app/features/replies/RepliesPanel.vue、新增同目錄 useReplies.ts、tests/replies/replies.test.ts 與本紀錄。

- 保留既有 props 及 suggested 事件。父層需保持元件掛載並依回傳 ticket.id 同步原案。以案件 ID 隔離載入、錯誤和政策快取。已有草稿的來源恢復不重新發出草稿事件，保留人工編輯。
- 缺政策的正式回傳由 Gateway 轉 needs_review，若送入不合約的缺引用草稿，介面阻擋並顯示資料錯誤。已結案且無快取時僅顯示引用 ID。
- pnpm install --offline --frozen-lockfile、pnpm lint、pnpm typecheck 通過。pnpm exec vitest run tests/replies 通過 5/5，涵蓋連點、政策缺失、人工處理、503、切案與恢復來源。
- 未測真實瀏覽器或其他模組，待整合驗證。無新增依賴及共用介面變動。
