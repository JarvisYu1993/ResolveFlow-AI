# 工作台架構與 API 合約 v0.1

Phase 0 已確認。Phase 1 候選基準以 shared/contracts/index.ts 為型別入口，ListState 以 status 區分，失敗分支另附 error。以原需求第 4 節為基礎。下述回傳封裝、長度、查單順序、比對規則及事件是本次提案。主協調者在 Phase 1 驗收時鎖定。

## 頁面與資料流

唯一路由 `/`。1440px 左側窄欄只放工作台名稱及模擬提示，中間放建立表單和案件清單，右側依序呈現訂單、建議、審核。390px 同順序單欄，選案後焦點移至明細標題，可回清單。空清單提示建立首案。載入顯示進度並鎖定對應按鈕，錯誤就地提示、聚焦錯誤欄位，成功用文字宣告。所有控制項有繁中標籤、鍵盤操作和可見焦點。頁首說明「僅供虛構資料演示，重新整理會清空，不會送出訊息」。

Nuxt 4 的 app/pages/index.vue 負責組合三個 Vue 3 Composition API 模組。Nuxt UI 配合 Tailwind CSS 統一表單與斷點。TypeScript strict 約束開發介面，Zod 在執行期驗證輸入、結果及狀態。由 shared/contracts 提供型別與 schema，禁止反向依賴 UI。

主協調者在 app/services 組裝每個瀏覽器應用實例唯一的 TicketGateway。app/mocks 持有記憶體案件與固定資料，初始空清單，重整歸零，不使用持久儲存、跨請求單例、Nitro 端點或外網。只在客戶端啟動資料操作。Pinia 保存清單快照和 selectedId，由整合層按 id 更新，元件不得自行改寫。表單、載入、錯誤和未儲存編輯留在 UI 層，按案件隔離。未來只替換為 HTTP adapter 並映射相同結果，代價是增加轉換層和一致性測試。正式授權、持久化與併發控制另案處理。

## 資料字典

所有欄位必填，除非標有 ?。時間為 UTC ISO 8601，畫面以 Asia/Taipei 顯示。文字先 trim，再以 Unicode code point 計數。

| 模型 | 欄位與不變條件 |
|---|---|
| CreateInput | orderId 轉大寫後符合 ^DEMO-[0-9]{3}$，共 8 字元。question 1–1000 字 |
| Ticket | id 為遞增字串 T-0001 起，orderId、question 同上，status 為 pending、drafted、needs_review、resolved。另含 createdAt、draft?、resolution?、resolvedAt?。後兩者只在完成時成對出現 |
| Order | id 同訂單格式，status 為 processing、shipped、delivered、cancelled。shippingStatus 為物流描述，updatedAt 為更新時間 |
| Policy | id 為唯一字串，title、body 為非空純文字，均屬虛構店規 |
| Draft | text 為草稿，sourcePolicyIds 為不重複字串陣列，recommendation 為 ready_for_review 或 review。前者要求非空文字及有效來源，後者使用空文字與空陣列 |
| Suggestion | ticket 為更新後的 Ticket，policies 為依引用次序排列的 Policy 陣列，與 ticket.draft.sourcePolicyIds 完全對應 |
| AppError | code 見下表，message 為可展示的繁中純文字，retryable 為布林值 |

## TicketGateway

統一回傳 Promise 包含 Result。成功為 ok=true 與 data，失敗為 ok=false 與 error。預期錯誤不拋例外。adapter 捕捉傳輸失敗並轉 UNAVAILABLE，回傳結構錯誤轉 VALIDATION 且不更新快照。以下為操作名，沒有 HTTP 路由。

| 操作 | 成功 data | 行為及失敗 |
|---|---|---|
| createTicket(input) | Ticket | 內部先查單，命中才建立 pending，回傳前完成驗證。找不到不留孤兒案件。相同訂單可有不同案件 |
| listTickets() | Ticket[] | 新到舊，時間相同按 id 數值遞減，空陣列合法 |
| getOrder(orderId) | Order | 選案時讀取，格式正確但不存在回 NOT_FOUND |
| suggestReply(ticketId) | Suggestion | 只對 pending 執行首次比對。drafted 或 needs_review 再讀回相同建議及政策，切回案件可恢復來源。完成後拒絕重新生成 |
| resolveTicket(ticketId, editedText) | Ticket | 人工明確確認且 trim 後 1–1000 字才呼叫。原子檢查狀態，保留原 draft，寫入 resolution 與 resolvedAt，無外部動作 |

| code | 模擬語意 | retryable | UI |
|---|---|---|---|
| VALIDATION | 422 格式或長度不符 | false | 標明欄位並修正，異常回傳則提示資料格式錯誤 |
| NOT_FOUND | 404 訂單或案件不存在 | false | 修正編號再送，案件消失則重讀清單 |
| UNAVAILABLE | 503 暫時失敗 | true | 原地手動重試同一操作，保留輸入 |
| CONFLICT | 409 非法轉移或重複完成 | false | 重讀案件，保留第一筆完成紀錄 |

## 規則與狀態

固定 updatedAt 為 2026-12-01T00:00:00Z。DEMO-001 為 shipped／已出貨，DEMO-002 為 processing／備貨中，DEMO-003 為 delivered／已送達。其餘合法編號如 DEMO-999 皆不存在。測試可注入時鐘。延遲預設 300ms，測試可調為 0。依方法注入 normal、404、503-once，最後一種僅首次在寫入前失敗，以新實例重設。

| 政策 ID 與標題 | 唯一命中條件 | 店規內文 |
|---|---|---|
| P-SHIP 物流查詢 | shipped 且含「包裹」或「物流」其中之一 | 只提供目前出貨狀態，到貨日期仍待物流確認。 |
| P-CANCEL 取消申請 | processing 且含「取消」 | 備貨中可提出申請，是否取消需人工核對。 |
| P-RETURN 退貨申請 | delivered 且含「退貨」 | 已送達可提出退貨需求，資格與後續處理需人工核對。 |

- pending 在唯一意圖、狀態匹配且來源完整時進 drafted。固定模板只組合物流描述與對應店規。例如 DEMO-001 的「我的包裹在哪」得到「您的訂單已出貨，到貨日期仍待物流確認。」並引用 P-SHIP。
- 未知、跨意圖、含退款要求、狀態不符、已建案但缺訂單資訊或政策缺失，pending 進 needs_review，回 review 空草稿，提示「資料不足，請人工撰寫」。傳輸失敗與找不到案件維持原狀。不得補造來源或信心分數。
- drafted 可修改或保留建議，needs_review 必須自行輸入。兩者都需勾選「已核對內容」再按「確認完成」，文字改動重設勾選。成功才進 resolved，顯示最終文字和時間，唯讀。pending 不能直接完成。resolved 再提交回 CONFLICT。失敗不產生部分寫入。

## 模組介面

每個入口接收唯讀 props。gateway 僅暴露該列允許的方法。整合層負責 listTickets、分派選取及同步 Pinia。初始清單載入完成前禁建案，避免舊結果覆蓋。事件括號內為 payload。

| 入口 | props | 可呼叫方法 | emits |
|---|---|---|---|
| TicketsPanel | tickets、selectedId 或 null、listState、gateway | createTicket、getOrder | created(Ticket)、selected(id)、retryList() |
| RepliesPanel | ticket、gateway | suggestReply | suggested(Suggestion) |
| ReviewPanel | ticket、gateway | resolveTicket | resolved(Ticket)、conflict(id) |

listState 為 loading、empty、error、success，error 附 AppError。無選案不掛載後兩者。created 自動選取，查單展示失敗只重查明細。suggested 更新對應案件，政策留給建議區。ReviewPanel 以 ticket.id 緩存已編輯文字，僅在未改動時帶入草稿，完成後清除。切案重置確認，遲到結果只更新原案，禁止覆蓋已完成狀態。各操作按案件加執行中鎖，重試不清空文字。
