# TaskBoard

企業內部任務看板。React + TypeScript + Vite 前端，ASP.NET Core Web API（.NET 10）後端。
不需要資料庫與任何外部服務，資料以 JSON 檔儲存。

## 功能清單
- **登入與角色**：帳號密碼登入（JWT）；全域角色 Admin / Member，看板角色 Owner / Editor / Viewer。
- **看板**：看板清單（完成進度、成員、逾期數）、修改、刪除；成員、欄位（含 WIP 上限與順序）、標籤、里程碑管理。建立看板時在同一頁填好成員、欄位、標籤與里程碑。
- **總覽**：未完成、逾期、即將到期與近期完成的統計，我負責或協作的卡片、各看板進度、優先級分布、最近活動。
- **行事曆**：依到期日排列的月曆，可切換「我的工作」或「專案」（全部或單一看板）；手機寬度改為清單。
- **甘特圖**：看板卡片的時間軸，顯示前置任務連線、逾期、延遲風險與里程碑。
- **落後分析**：依主要負責人彙總逾期情況，指出延遲源頭與被牽動的後續任務、里程碑達成風險。
- **卡片**：新增、編輯、主要負責人與多位協作者、優先級、開始日期與到期日、前置任務、里程碑、標籤、逾期標示、封存與還原；檢視者與已封存卡片顯示唯讀版面。
- **拖曳**：跨欄或同欄調整順序（支援滑鼠與鍵盤）。
- **留言與活動紀錄**：卡片留言、卡片活動紀錄、看板活動頁（分頁）。
- **篩選**：依指派對象、標籤、優先級、是否逾期、關鍵字篩選，條件保留在網址上。
- **衝突處理**：多人同時修改同一張卡片時提示衝突，可重新套用或放棄自己的修改。
- **其他**：手機版面（RWD）、404 與無權限頁面、開發用 DEV 工具列。

## 環境需求
- .NET 10 SDK
- Node.js LTS（前端 Vite 需要，請自行安裝）

## 啟動方式
首次執行前，在 `taskboard.client/` 安裝前端套件：

```powershell
npm install
```

接著擇一啟動：

- **Visual Studio**：開啟 `TaskBoard.slnx`，以 `TaskBoard.Server` 為啟動專案按 F5。
- **命令列**（在儲存庫根目錄）：

```powershell
dotnet run --project TaskBoard.Server --launch-profile https
```

啟動後開啟 `https://localhost:58016`（SpaProxy 自動啟動 Vite，`/api` 轉到後端 `https://localhost:7115`）。
瀏覽器不信任開發憑證時，執行一次 `dotnet dev-certs https --trust`。

## Mock 帳號
只存在於 Mock 資料；所有帳號**密碼統一**：`Taskboard123!`

| 帳號 | 全域角色 | 產品開發 | 行銷活動 | 內部營運 | 客服支援 | 人資招募 |
| --- | --- | --- | --- | --- | --- | --- |
| `admin1`、`admin2`、`admin3` | Admin | 視同 Owner | 視同 Owner | 視同 Owner | 視同 Owner | 視同 Owner |
| `member1` | Member | Owner | Viewer | Editor | Viewer | － |
| `member2` | Member | Editor | Owner | Viewer | － | Viewer |
| `member3` | Member | Viewer | Editor | Owner | － | － |
| `member4` | Member | Editor | － | － | Owner | Editor |
| `member5` | Member | － | Editor | Viewer | Editor | Owner |
| `member6` | Member | － | － | － | － | － |

- 「－」表示不是成員，看不到該看板。要比較檢視差異，可用 DEV 工具列切換：`admin1`（全部看板）、`member1`（四個看板、角色各異）、`member3`（較少看板）、`member6`（空白狀態）。
- 登入 API：`POST /api/auth/login`；目前使用者：`GET /api/auth/me`（`Authorization: Bearer <token>`）。
- Token 有效期 8 小時。開發用簽章金鑰在 `appsettings.Development.json`；其他環境以環境變數 `Jwt__SigningKey` 提供（至少 32 字元）。

## 資料與重置
- 種子資料在 `TaskBoard.Server/SeedData/`，首次使用時複製到 `TaskBoard.Server/App_Data/`（不納入版控）。之後的修改只寫入 `App_Data`。
- **重置（建議）**：按畫面上 DEV 工具列的「重置測試資料」，或呼叫 `POST /api/dev/reset`。會重新產生 `SeedData/*.json` 並覆蓋 `App_Data`，同時做自我驗證。
- **不重新產生種子資料**：停止伺服器後刪除 `TaskBoard.Server/App_Data/`，下次啟動時從現有的 `SeedData` 複製。
- 逾期、今日到期等日期是相對「產生當天（UTC）」計算，想要新鮮資料請用第一種方式。
- 範例資料有更新時，既有的 `App_Data` 不會自動改變，請重置一次。
- 重置會改寫 `SeedData/*.json`，不需要的變更請勿 commit。

## 開發工具（僅 Development 環境）
- DEV 工具列（只在前端開發模式顯示）：快速切換使用者、重置測試資料。
- `GET /api/dev/users`：列出所有 Mock 使用者。
- `POST /api/dev/switch-user/{userId}`：直接取得該使用者的 token。
- `POST /api/dev/reset`：重置資料並回傳驗證報告。
- 其他 API 的範例請求見 `TaskBoard.Server/TaskBoard.Server.http`。

## 商業規則摘要
完整內容見 [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)。

| 規則 | 摘要 |
| --- | --- |
| B1 可見性 | 看板只有成員看得到；Admin 對所有看板等同 Owner。 |
| B2 看板角色 | Owner 管理成員、看板設定、欄位、標籤、里程碑、刪除看板；Editor 處理卡片與留言；Viewer 唯讀。 |
| B3 欄位 | 新看板預設「待辦」「進行中」「完成」（建立時可調整，完成欄恰一個）；完成欄不設 WIP。未封存卡片數達 WIP 上限時不可再加入。欄位內沒有任何卡片（含已封存）才可刪除。 |
| B4 卡片 | 標題 1~100 字；描述最多 2000 字；主要負責人與協作者須為看板成員，有協作者必須有主要負責人；開始日期不晚於到期日；標籤須屬於同一看板。 |
| B5 移動 | 可跨欄或同欄改順序，順序保持連續；移入完成欄記錄完成時間，移出時清除。 |
| B6 逾期 | 到期日早於今天（UTC），且不在完成欄、未封存。回傳時計算，不存檔。 |
| B7 封存 | 已封存卡片不可編輯、移動、留言；Owner / Editor 可封存與還原；還原受 WIP 限制。 |
| B8 留言 | Owner / Editor 可留言（1~500 字）；留言者本人或 Owner / Admin 可刪除。 |
| B9 活動紀錄 | 建立、移動、指派變更、到期日變更、封存 / 還原、新增留言都會記錄。 |
| B10 樂觀鎖 | 更新與移動卡片須帶版本號；不符回 409 並附最新卡片；成功則版本 +1。 |
| B11 標籤 | 名稱 1~20 字，同看板內不重複（不分大小寫）；刪除標籤時同步從卡片移除。 |
| B12 前置任務與里程碑 | 前置任務限同看板、不可形成循環；里程碑名稱 1~30 字、同看板不重複，刪除時清除卡片上的設定。 |
| B13 落後分析 | 逾期且前面沒有逾期任務＝延遲源頭；前面也逾期＝被前置拖累；未逾期但前面逾期＝有延遲風險。 |
