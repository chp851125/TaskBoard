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
  Admin 不加入看板成員（用來驗證 B1）；每個看板成員為 Owner / Editor / Viewer 各一位。
- `JsonFileRepository<T>.OverwriteAppData` 只供 Dev reset 使用。

## 前端（taskboard.client/src）
- 資料夾：api / auth / components / pages / hooks / types。
