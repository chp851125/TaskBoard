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

## 前端（taskboard.client/src）
- 資料夾：api / auth / components / pages / hooks / types。
