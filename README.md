# TaskBoard

企業內部任務看板（簡化版 Trello）。React + TypeScript 前端，ASP.NET Core Web API 後端。

## 環境需求
- .NET 10 SDK
- Node.js LTS（前端 Vite 需要，請自行安裝）

## 開發執行
```powershell
dotnet run --project TaskBoard.Server --launch-profile https
```

## Mock 帳號（暫放區，之後整併）
- 只存在於開發環境的 Mock 資料；所有帳號**密碼統一**：`Taskboard123!`
- Admin：`admin1`、`admin2`、`admin3`；Member：`member1`、`member2`、`member3`
- 登入：`POST /api/auth/login`；目前使用者：`GET /api/auth/me`（`Authorization: Bearer <token>`）
- Token 有效期 8 小時；開發用簽章金鑰在 `appsettings.Development.json`，其他環境以環境變數 `Jwt__SigningKey` 提供（至少 32 字元）。

### Dev 端點（僅 Development 環境存在）
- `GET /api/dev/users`：列出所有 Mock 使用者
- `POST /api/dev/switch-user/{userId}`：直接取得該使用者的 token
- `POST /api/dev/reset`：重新產生 `SeedData/*.json` 並覆蓋 `App_Data`（含自我驗證報告）

> 日期型 Mock 資料（逾期、今日到期等）是相對「產生當天」計算；隔天想要新鮮資料，呼叫 `reset` 即可。
> 範例請求見 `TaskBoard.Server/TaskBoard.Server.http`。
