# TaskBoard 慣例

## 後端（TaskBoard.Server）
- 資料夾：Controllers / Services / Repositories / Models / Dtos / Exceptions / Dev / SeedData（另有 Middleware / Infrastructure，見下）。
- Service 介面 `IXxxService`，實作 `XxxService`。Controller 不寫規則。
- 例外：`BusinessRuleException`→400、`ForbiddenException`→403、`NotFoundException`→404、
  `ConcurrencyException`→409（含最新資料，放在 ProblemDetails 的 `latest` 擴充欄位）；
  統一由 `Middleware/ExceptionHandlingMiddleware` 轉成 ProblemDetails，訊息為繁體中文。未預期例外→500。
- 所有時間存 UTC；DueDate 為日期不含時間（`DateOnly`）。JSON 屬性用 camelCase，列舉以字串傳輸。

## 資料層
- 實體放 `Models/`，實作 `IEntity`（`int Id`）。列舉放 `Models/Enums.cs`：`GlobalRole`、`BoardRole`、`CardPriority`、`ActivityType`。
- `Repositories/IRepository<T>`：`GetAll`、`GetById`、`Add`、`Update`、`Delete`、`Find`（皆同步方法）。
- `Repositories/JsonFileRepository<T>`：檔名為「型別名稱 camelCase + s」，例如 `Card`→`cards.json`、`BoardColumn`→`boardColumns.json`、`ActivityLog`→`activityLogs.json`。
  - 每個 JSON 檔一把 `SemaphoreSlim`（以檔案路徑為 key，靜態共用），讀寫都鎖；寫入先寫 `.tmp` 再覆蓋。
  - `Add` 在鎖內以「現有最大 Id + 1」指派 Id。
  - 首次使用若 `App_Data/xxx.json` 不存在，從 `SeedData/xxx.json` 複製；路徑以 `ContentRootPath` 為基準。
- JSON 序列化設定集中在 `Infrastructure/JsonDefaults.cs`（camelCase、列舉字串），Repository 與 MVC 共用同一組規則。
- DI：`IRepository<>` 以 open generic 註冊為 Singleton。

## 驗證與目前使用者
- JWT Bearer（`Microsoft.AspNetCore.Authentication.JwtBearer` 10.x，需與 .NET 10 同主版號）。設定節 `Jwt`（`Infrastructure/JwtOptions`）：Issuer、Audience、SigningKey、ExpireHours（8）。
  開發金鑰在 `appsettings.Development.json`；其他環境用環境變數 `Jwt__SigningKey`，沒設定啟動即失敗。
- Claims 使用原始名稱（`MapInboundClaims=false`）：`sub`=使用者 Id、`unique_name`=帳號、`role`=`GlobalRole` 字串。
- `UnauthorizedException`→401（帳號密碼錯誤、未登入）；token 缺少或無效由 JwtBearer 的 OnChallenge 回 ProblemDetails 401。
- Service 一律注入 `Services/ICurrentUser`（`Id`、`Role`、`IsAdmin`、`IsAuthenticated`）判斷權限，不直接碰 HttpContext。
- 需登入的 Controller / Action 加 `[Authorize]`；登入以外預設不開放匿名。
- 密碼以 `Infrastructure/PasswordHasher`（PBKDF2，格式 `v1.迭代.salt.hash`）雜湊。
- 目前使用者 DTO：`Dtos/UserDto`（不含密碼雜湊）。

## Dev 工具（僅 Development）
- 放 `Dev/`：`SeedGenerator`（確定性、日期相對執行當天 UTC）、`SeedVerifier`（自我驗證）、`DevDataService`（reset）、`DevController`（`/api/dev/*`）。
- `DevController` 與 `DevDataService` 只在 Development 註冊；其他環境由 `DevFeatureProvider` 移除控制器，路由不存在。
- Dev 端點命名規則：`/api/dev/...`；新增 Dev 功能一律放 `Dev/` 命名空間（否則不會被移除）。
- Mock 資料慣例：Order 從 0 起算且同欄（含已封存卡片）連續；Mock 帳號 `admin1~3`、`member1~3`，密碼統一（見 README）；
  Admin 不加入看板成員（用來驗證 B1）。
- 看板內容定義在 `SeedGenerator.BoardTemplates`：成員（第一位 Owner、第二位 Editor）、標籤、欄位、卡片、留言。各使用者可見看板與角色刻意不同，`member6` 不屬於任何看板；調整時同步更新 README 帳號表。
- `JsonFileRepository<T>.OverwriteAppData` 只供 Dev reset 使用。

## 看板 API（階段 3）
- 權限一律走 `Services/IBoardAccess.Require(boardId, 最低角色)`：非成員且非 Admin→404（B1，看板不可見）；角色不足→403；Admin 視為 Owner。
  之後卡片、留言等 Service 也用它，不要自行查 BoardMember。`BoardRole` 數值越小權限越高（Owner=0、Editor=1、Viewer=2）。
- Service：`IBoardService`（看板）、`IBoardMemberService`（成員）、`IColumnService`（欄位）、`ILabelService`（標籤）、`IMilestoneService`（里程碑），皆 Scoped。
  會影響「最後一位 Owner」「Order 連續」「名稱不重複」的寫入，用 Service 內的 `static readonly object Gate` 互斥。
- 共用輸入驗證放 `Infrastructure/InputRules`（去除前後空白後檢查長度，違反丟 `BusinessRuleException`）。
- 長度上限（Service 常數）：看板名稱 50、看板說明 500、欄位名稱 30、標籤名稱 20（B11）；標籤顏色 `#RRGGBB`（存小寫）。
- Request DTO 中「缺漏會被預設值誤判」的欄位（列舉、Id、Order）一律宣告為可為 null 並加 `[Required]`，Controller 用 `.Value` 取值。
- 路由（皆需登入）：
  - `GET/POST /api/boards`、`GET/PUT/DELETE /api/boards/{boardId}`
  - `GET /api/boards/{boardId}/members/candidates`（尚未加入的使用者，僅 Owner；回 `MemberCandidateDto`）
  - `POST /api/boards/{boardId}/members`、`PUT|DELETE .../members/{userId}`（PUT 改角色）
  - `POST /api/boards/{boardId}/columns`、`PUT|DELETE .../columns/{columnId}`（PUT 改名）、`PUT .../{columnId}/order`、`PUT .../{columnId}/wip-limit`
  - `GET|POST /api/boards/{boardId}/labels`、`PUT|DELETE .../labels/{labelId}`
- 欄位規則：新欄位排在最後且 `IsDoneColumn=false`；完成欄不可刪、不可設 WipLimit（null 可）；WipLimit 須 ≥1 或 null；欄位內有任何卡片（含已封存）不可刪；刪除/移動後 Order 重新壓成連續（0 起算）。
- 系統性改動卡片（移除成員、刪標籤、刪里程碑）一律 `Version++` 與更新 `UpdatedAt`，讓 B10 能偵測衝突；改動指派先寫 `ActivityType.AssigneeChanged` 紀錄。
- 刪除看板會連動刪除欄位、成員、標籤、里程碑、卡片、留言、活動紀錄。

## 卡片 API（階段 4）
- Service：`ICardService`；DTO 在 `Dtos/CardDtos.cs`（`CardDto`、`CreateCardRequest`、`UpdateCardRequest`、`MoveCardRequest`）；長度上限：標題 100、描述 2000。
- 路由（皆需登入；讀取 Viewer 以上，寫入 Editor 以上）：
  - `GET /api/boards/{boardId}/cards`（未封存）、`GET .../cards/archived`、`GET .../cards/{cardId}`
  - `POST .../cards`、`PUT .../cards/{cardId}`（整筆取代）、`PUT .../{cardId}/move`、`POST .../{cardId}/archive`、`POST .../{cardId}/restore`
- 版本（B10）：修改與移動必帶 `version`，成功即 `Version+1`（即使內容沒變）；版本比對先於封存與其他檢查，不符回 409，`latest` 為 `CardDto`。封存 / 還原不需帶版本，但同樣 `Version+1`。
- 順序：`Order` 同欄（含已封存卡片）從 0 連續。移動請求的 `targetIndex` 是目標欄「未封存卡片」中的位置。封存 / 還原不改順序。其他卡片因重新編號而改 `Order` 時，不動其 `Version` 與 `UpdatedAt`。
- `IsOverdue`（B6）以 UTC 日期判斷，只在 `CardDto` 計算，不存檔。直接建立在完成欄的卡片也設定 `CompletedAt`。
- 任何「讀卡片 → 判斷 → 寫回」的流程都要鎖 `Services/CardWriteGate.Sync`；若 Service 另有自己的 `Gate`，先鎖 `Gate` 再鎖它。
- 活動紀錄：`Description` 格式為「{操作者顯示名稱} {動作}」，名稱類文字用『』包住。一般內容修改（標題、描述、優先級、標籤）寫 `ActivityType.CardUpdated`；指派與到期日變更各自另寫一筆；沒有實際變更（含原地移動）不寫。
- 列舉型輸入需在 Service 用 `Enum.IsDefined` 檢查（JSON 轉換器接受數字），例如 `CardPriority`、`BoardRole`。
- 根目錄 `README.md` 是啟動方式、Mock 帳號、重置資料與規則摘要的唯一說明處；這些行為有變動時要同步更新。文件不提及其他看板軟體名稱。

## 留言、活動紀錄與篩選（階段 5）
- Service：`ICommentService`（留言）、`IActivityService`（活動紀錄寫入與查詢），皆 Scoped。DTO 在 `Dtos/CommentDtos.cs`、`Dtos/ActivityDtos.cs`；分頁回應共用 `Dtos/PagedResult<T>`（`items`、`page`、`pageSize`、`totalCount`、`totalPages`）。
- 寫活動紀錄一律呼叫 `IActivityService.Record(card, type, action)`（目前使用者為操作者，自動加上顯示名稱）；成員移除是系統性紀錄，維持自行寫入。
- 路由（皆需登入）：
  - `GET|POST /api/boards/{boardId}/cards/{cardId}/comments`、`DELETE .../comments/{commentId}`
  - `GET /api/boards/{boardId}/activities?page=`（每頁 20，`page` 從 1 起算，超出範圍回空清單）
  - `GET /api/boards/{boardId}/cards/{cardId}/activities`（不分頁）
- 排序：留言舊到新；活動紀錄新到舊（同時間以 Id 大者在前）。讀取皆 Viewer 以上，已封存卡片仍可讀。
- 留言（B8）：內容上限 500；新增需 Editor 以上；刪除需 Editor 以上且為留言者本人或 Owner/Admin（降為 Viewer 的留言者不可刪）；已封存卡片不可新增也不可刪除留言。新增 / 刪除留言不改卡片 `Version`；刪除不寫活動紀錄。
- 卡片篩選：`GET /api/boards/{boardId}/cards` 查詢參數 `assigneeId`、`labelId`、`priority`（只接受名稱，不分大小寫）、`isOverdue`（true/false）、`keyword`（標題或描述包含，不分大小寫），以 AND 組合；省略或空白代表不篩選。只作用於未封存清單。參數型別用 `Dtos/CardFilter`。
- 查詢參數 / 路由值型別不符的訊息在 `Program.cs` 以 `ModelBindingMessageProvider` 設為繁體中文。

## 多人指派、排程與落後分析（階段 13）
- 卡片的 `AssigneeId` 一律指「主要負責人」，其他人放 `CollaboratorIds`；判斷「是否指派給某人」用 `CardRules.IsAssignedTo`，循環檢查用 `CardRules.HasDependencyCycle`。
- 建立看板用 `CreateBoardRequest`：全部驗證通過才寫入；欄位 / 標籤 / 里程碑的格式檢查共用各 Service 的 static 方法（`ColumnService.EnsureWipLimit`、`LabelService.Validate`、`MilestoneService.ValidName`）。
- 落後分析（B13）只寫在 `IDelayReportService`（`DelayReportService`、`DelaysController`、`Dtos/DelayDtos.cs`）；前端不自行判斷延遲種類。
- 路由：`GET /api/boards/member-candidates`、`GET|POST /api/boards/{boardId}/milestones`、`PUT|DELETE .../milestones/{milestoneId}`、`GET /api/delays?boardId=`。
- 前端路由：`/boards/new`（`NewBoardPage`）、`/boards/:boardId/gantt`（`GanttPage`）、`/delays?boardId=`（`DelayReportPage`）。API 檔 `milestonesApi`、`delaysApi`，型別 `types/delay.ts`。
- 多選欄位一律用 `components/MultiSelectField`（勾選框 + 可按「×」移除）；看板成員名稱用 `components/memberName`；卡片名稱 / 前置任務選項用 `hooks/useBoardCards`。
- 其他共用：`MilestoneList`、`delayLabels.ts`（延遲種類、里程碑狀態的中文與顏色）、`GanttChart`、`ganttScale.ts`、`ganttStates.ts`。甘特圖不引入圖表套件。
- 狀態不可只靠顏色表示，需併用文字或符號。

## 前端（taskboard.client/src）
- 資料夾：api / auth / components / pages / hooks / types。
- 套件：`react-router-dom` 7、`@mui/material` 9（+ `@emotion/react`、`@emotion/styled`）。主題在 `theme.ts`；樣式用 MUI 元件與 `sx`，不另寫全域 CSS。MUI 以路徑匯入（`@mui/material/Button`）。
- 匯入用相對路徑；元件用具名匯出（`App` 例外）。

### API 呼叫（`src/api/`）
- 一律經 `client.ts` 的 `apiRequest<T>(path, options)`，`path` 不含 `/api`。自動帶 Bearer token；`anonymous: true` 用於登入與 Dev 端點。
- 每個資源一個檔案 `xxxApi.ts`，匯出同名物件（`authApi`、`devApi`）。
- 失敗一律丟 `ApiError`（`status`、`message`、`fieldErrors`、`latest`；連不到伺服器時 `status` 為 0）；顯示訊息用 `getErrorMessage(error)`。
- 帶 token 的請求回 401 時清除 token 並登出，由路由保護導回登入頁；元件不需自行處理。
- token 只經 `tokenStorage.ts` 存取（sessionStorage，key `taskboard.token`）。

### 型別（`src/types/`）
- 對應後端 DTO，名稱與後端相同；依資源分檔，由 `types/index.ts` 匯出。後端 DTO 有變動要同步修改。
- 列舉為 camelCase 字串聯集；`DateTime` 與 `DateOnly` 皆為 `string`。

### 驗證、路由與版面
- `auth/`：`AuthContext.ts`（型別與 context）、`AuthProvider.tsx`、`useAuth.ts`、`RequireAuth.tsx`。元件以 `useAuth()` 取得目前使用者。
- 路由定義在 `App.tsx`：`/login` 以外的頁面一律放在 `RequireAuth` → `AppLayout` 之下。頁面放 `pages/XxxPage.tsx`。
- 版面元件（`components/`）：`AppLayout`（頂部導覽，連結加在 `NAV_ITEMS`）、`DevToolbar`、`roleLabels.ts`（全域角色中文名稱）。
- `DevToolbar` 只在 `import.meta.env.DEV` 顯示。切換使用者或重置資料後頁面會重新掛載，頁面在掛載時抓資料即可。

### 看板畫面（階段 7）
- 路由：`/`（看板清單 `BoardListPage`）、`/boards/:boardId`（`BoardPage`）、`/boards/:boardId/manage`（`BoardManagePage`，分頁：看板設定、成員、欄位、標籤、里程碑）。`:boardId` 一律用 `hooks/useBoardId` 解析，不合法顯示 `NotFoundPage`。
- 畫面權限判斷集中在 `auth/boardPermissions.ts`（`canManageBoard`），元件不直接比對角色字串；只影響顯示，權限以後端為準。管理入口只給 Owner（Admin 的 `myRole` 為 owner）；直接輸入管理頁網址的其他角色只看到提示。
- 抓資料用 `hooks/useResource(load)`（`data`、`error`、`loading`、`reload`；`load` 須為穩定參考；403 / 404 會丟棄舊資料）。寫入用 `hooks/useAction()`（`busy`、`error`、`run`、`clearError`）。
- 寫入後一律呼叫 `reload` 重抓，不在前端自行拼湊結果。
- 共用元件：`LoadingState`、`ErrorAlert`（可附重試 / 關閉）、`EmptyState`、`FormDialog`（表單對話框外殼，需要時才掛載）、`ConfirmDialog`（不可復原操作的確認）、`BoardFields`、`LabelChip`、`CardItem`、`BoardColumnView`。
- 看板管理頁的分頁元件放 `components/manage/`，檔名 `XxxPanel.tsx`，props 用 `ManagePanelProps`（`board`、`onChanged`）。
- 角色與優先級的中文名稱、顏色及輸入長度上限放 `components/boardConstants.ts`（長度需與後端 Service 常數一致）。
- API 檔案：`boardsApi`、`membersApi`、`columnsApi`、`labelsApi`、`cardsApi`、`commentsApi`。

### 卡片畫面（階段 8）
- 卡片相關元件放 `components/card/`：`CardDrawer`（側邊抽屜外殼，以 `key={cardId}` 掛載）、`CardEditor`（編輯、衝突、封存 / 還原）、`CardFields`（新增與編輯共用欄位）、`CreateCardDialog`、`ConflictPanel`、`CardComments`；表單型別與純函式放 `cardDraft.ts`。
- 開啟中的卡片記在查詢參數 `?card=`，用 `hooks/useSelectedCard()`。已封存清單頁為 `/boards/:boardId/archived`（`ArchivedCardsPage`）。
- 權限判斷加在 `auth/boardPermissions.ts`：`canEditCards`（Owner / Editor）、`canDeleteComment`（B8）；已封存另由元件依 `card.isArchived` 排除（B7）。
- 樂觀鎖（B10）：編輯表單保留所依據的 `CardDto`，送出帶其 `version`。收到 409 時顯示 `ConflictPanel`；「重新套用我的修改」以 `rebaseDraft` 只把自己改過的欄位套到最新版本再送出，「放棄」改用最新版本。卡片已封存時只能放棄。
- WIP 等商業規則不在前端預先擋（欄位已滿仍可按「新增」），直接顯示後端訊息。
- 驗證：前端先擋必填與長度；後端 `fieldErrors` 顯示在對應欄位（`toCardFieldErrors`），其他訊息用 `ErrorAlert`。
- `useAction` 另回傳 `fieldErrors`；進行中再次呼叫 `run` 會忽略並回 `false`。送出鈕用 MUI `Button` 的 `loading`（`FormDialog` 已內建）。
- 日期顯示用 `components/formatDate.ts`（`formatDate`、`formatDateTime`）。卡片與留言長度上限同樣放 `boardConstants.ts`。

### 拖曳（階段 9）
- 套件 `@hello-pangea/dnd`。`DragDropContext` 在 `BoardPage`，欄位（`BoardColumnView`）是 `Droppable`（`droppableId` = 欄位 Id），卡片（`CardItem`）是 `Draggable`（`draggableId` = 卡片 Id）。
- 拖曳邏輯放 `hooks/useBoardDnd`：樂觀更新、呼叫 `cardsApi.move`、重抓。這是「寫入後重抓、不在前端拼湊」的唯一例外，只暫時調整欄位與順序，`completedAt`、`isOverdue`、`version` 以重抓結果為準。
- 移動失敗（WIP、409、403 等）回復原位、重抓並在看板上方顯示後端訊息。移動處理中（含重抓）全部卡片暫停拖曳，避免帶舊的 `version`。
- 可拖曳條件：`canEditCards` 且未封存。已滿欄位不停用放置，只在別欄卡片拖到上方時提示「無法移入」，原因由後端回覆。
- 拖曳中不可改變看板的版面尺寸（含上方訊息）；提示用 `outline`、底色。清單內卡片間距用 margin，不用 flex `gap`。
- 鍵盤：可拖曳的卡片以空白鍵拿起 / 放下、Enter 開啟；操作說明與朗讀訊息用繁體中文。
- 卡片有 `completedAt` 時在看板卡片上顯示「完成於」。

### 篩選、活動紀錄、RWD 與錯誤頁（階段 10）
- 看板篩選條件記在查詢參數，名稱與卡片清單 API 相同（`assigneeId`、`labelId`、`priority`、`isOverdue=true`、`keyword`）；不合法的值視為未篩選。讀寫一律經 `hooks/useCardFilter`；改查詢參數時保留其他參數（`?card=` 亦同）。
- 篩選由後端執行：`hooks/useFilteredCardIds` 取得符合的卡片 Id。看板仍持有全部卡片，欄位的張數與 WIP 以全部卡片計算。
- 篩選中拖曳：`useBoardDnd` 把畫面位置換成整欄位置，放在目前該位置的可見卡片之前，後面沒有可見卡片時放到欄尾。
- 篩選列為 `components/BoardFilterBar`；關鍵字停止輸入 300ms 後套用，輸入法組字中不套用。
- 活動紀錄：看板活動頁 `/boards/:boardId/activities`（`BoardActivitiesPage`，頁碼 `?page=`）；卡片面板用 `components/card/CardActivities`；清單共用 `components/ActivityList`（描述未以操作者名稱開頭時由前端補上）。API 檔 `activitiesApi`。
- `useResource(load, revision?)`：`revision` 改變時背景重抓；另回傳 `errorStatus`。
- 錯誤頁：頁面主要資料的錯誤用 `pages/PageError`（404→`NotFoundPage`、403→`ForbiddenPage`，其他→`ErrorAlert`）；整頁錯誤外殼為 `components/ErrorPage`。
- 清單沒有資料時一律顯示文字：整區用 `EmptyState`，欄位或面板內用次要文字。
- RWD 以 MUI 斷點 `sm` 區分手機：導覽與帳號收進選單、篩選列收合、欄位橫向捲動、卡片面板全螢幕且標題列固定、`DevToolbar` 不固定在底部。

### 總覽與行事曆
- 後端：`IOverviewService`（`OverviewService`、`OverviewController`、`Dtos/OverviewDtos.cs`）；路由 `GET /api/dashboard`、`GET /api/calendar?from=&to=`（`yyyy-MM-dd`，含兩端，最多 62 天）。
- 跨看板的可見範圍一律用 `IBoardAccess.Visible()`（B1）；逾期判斷一律用 `Services/CardRules`（B6）。
- 前端路由 `/dashboard`（`DashboardPage`）、`/calendar`（`CalendarPage`，查詢參數 `?month=yyyy-MM`、`?view=project`、`?boardId=`；預設為「我的工作」）；API 檔 `overviewApi`，型別 `types/overview.ts`。
- 行事曆日期以 UTC 字串運算（`components/calendarMonth.ts`）；跨看板的卡片連結用 `components/cardLink.ts`。

### 視覺風格
- 淺色底搭配卡片：區塊用 `Paper variant="outlined"`（陰影在 `theme.ts` 統一設定）；可點擊的大卡片用 `HOVER_LIFT`。
- 共用元件：`PageHeader`（頁面標題卡）、`SectionCard`（有標題的區塊）、`UserAvatar`、`ProgressMeter`、`OverviewCardRow`；活動描述用 `components/activityText.ts`。
- 版面寬度 `maxWidth="xl"`；看板欄位平均分配寬度（最小 240px），放不下才橫向捲動。
- 看板卡片左側色條代表優先級（`PRIORITY_ACCENTS`），並保留文字標示。
- 不可編輯的卡片（檢視者、已封存）用 `components/card/CardDetailView`，不顯示停用的表單。
- `BoardSummaryDto` 的卡片數、完成數、逾期數只算未封存卡片。
