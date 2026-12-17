# 分工、驗收與放行條件

2026-12-17 · Phase 2 已確認（2583408），Phase 3 尚未啟動。功能分支從 56cffc0 建立，整合分支保留桌面 main 6734bd9 的歷史。三個模組均由 Codex 分開執行，原定 Claude Code 角色由 Codex 代行。

## 寫入權限

下表的「共用」僅授予主協調者，指 app/pages/**、app/layouts/**、app/components/shared/**、app/services/**、app/mocks/**、app/stores/**、app/plugins/**、app/assets/**、app/app.vue、shared/contracts/**、tests/shared/**、tests/integration/**。根配置限定 package.json、pnpm-lock.yaml、nuxt.config.ts、tsconfig.json、eslint.config.mjs、vitest.config.ts、.env.example、.gitignore。文件組為 AGENTS.md、CLAUDE.md 和 docs 下 PRODUCT、CONTRACTS、TASKS、SECURITY、AI-LOG 五份 Markdown。主協調者每階段可維護文件組，其他人限個別交接檔。

| ID | Owner | Branch（預定） | 可寫入範圍 | 依賴 | 工作與驗收 | 狀態 |
|---|---|---|---|---|---|---|
| T-001 | 主協調者 | docs/phase-0 | 文件組 | 原始需求 | 七檔、引用、合約、權限檢查 | 已核准 |
| T-101 | 主協調者 | chore/foundation | 共用、根配置、README.md、三模組各自入口 stub | T-001 核准 | 核對 Node 與 pnpm，建 Nuxt shell、Zod、Mock 骨架與測試，啟動及全檢 | 已核准，開埠受限 |
| T-200 | 主協調者 | feat/gateway | 共用，凍結介面唯讀 | T-101 核准及 SHA | 固定資料、規則、狀態和錯誤，測 AC01–AC08 | 已整合 |
| T-201 | A · Codex | feat/tickets | app/features/tickets/**、tests/tickets/**、docs/handoffs/tickets.md | T-101 核准及 SHA | F1，AC01–AC03、AC05、AC08，pnpm exec vitest run tests/tickets | 已整合 |
| T-202 | B · Codex 代行 | feat/replies | app/features/replies/**、tests/replies/**、docs/handoffs/replies.md | T-101 核准及 SHA | F2，AC01、AC03、AC04、AC07，pnpm exec vitest run tests/replies | 已整合 |
| T-203 | C · Codex | feat/review | app/features/review/**、tests/review/**、docs/handoffs/review.md | T-101 核准及 SHA | F3，AC01、AC03–AC06、AC08，pnpm exec vitest run tests/review | 已整合 |
| T-204 | 主協調者 | integration/mvp | 共用及合併已審分支 | T-200、T-201、T-202、T-203 | 審差異，串接事件，AC01–AC08 及全檢 | 已確認 |
| T-301 | 主協調者兼 QA | qa/mvp | tests/integration/**、docs/QA.md、docs/SECURITY.md | T-204 核准 | AC01–AC10、全檢及安全證據 | 未開始 |
| T-401 | 主協調者 | docs/interview | 文件組、README.md、docs/DEMO.md | T-301 核准 | 依實測核對提案、程式與 README、AI 與資安紀錄、3–5 分鐘示範稿 | 未開始 |

T-101 只建立 app/features/tickets/TicketsPanel.vue、app/features/replies/RepliesPanel.vue、app/features/review/ReviewPanel.vue 三個空入口並確認 props/events。baseline 後入口所有權移交 A/B/C，主協調者不能直接改。各功能可用合約替身平行測試。Phase 3 發現缺陷須先由主協調者建立限原 owner、原路徑的修復任務，再重驗。

## 驗收清單（完整流程待驗，基礎測試見 README）

| ID | 重現方式 | 預期 |
|---|---|---|
| AC01 | DEMO-001＋我的包裹在哪 → 建案 → 建議 → 編輯 → 勾選並確認 | 已出貨、P-SHIP、最終文字、完成時間與 resolved 一致 |
| AC02 | DEMO-999 查無資料，改為 DEMO-002 問取消，再以 DEMO-003 問退貨 | 先 NOT_FOUND 且未建案，修正後分別引用 P-CANCEL、P-RETURN |
| AC03 | 逐一對建案、查單、建議及完成注入 503-once，按重試 | 首次 UNAVAILABLE，原輸入與人工編輯仍在，重試只成功一次 |
| AC04 | 詢問發票、同時問取消與物流、移除匹配政策 | needs_review、無來源承諾，人工從空白撰寫可完成 |
| AC05 | 錯誤 ID，問題及最終文字分別測空白、1、1000、1001 字 | 僅有效邊界可提交，錯誤指出欄位且不改資料 |
| AC06 | 未勾選、勾選後改字、快速連點、對已完成案再次提交 | 需重新確認，唯一完成紀錄，重送 CONFLICT |
| AC07 | 啟用延遲，A 案請求中切 B 再切回，保留人工編輯 | 不串案、不覆蓋編輯、來源仍可查核 |
| AC08 | 空清單開始，鍵盤操作 1440px 及 390px，重整 | loading、empty、error、success 清晰，焦點可追蹤，重整清空 |
| AC09 | 執行安全表 S1–S5，記錄瀏覽器、步驟和結果 | 至少一項防護實測，阻斷缺陷需修正重驗 |
| AC10 | 乾淨安裝、啟動並執行全檢 | 保留每項退出狀態和錯誤，失敗不得標完成 |

全檢逐一執行 pnpm lint、pnpm typecheck、pnpm test、pnpm build。啟動以 pnpm dev 驗證。Phase 0 只檢查文件。各階段均需使用者確認後放行。Phase 4 後不自動開發商業版。

[階段驗證紀錄](PHASE-VERIFICATION.md) 彙整各版本的測試結果與待驗項目。
