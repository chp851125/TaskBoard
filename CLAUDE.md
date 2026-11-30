# CLAUDE.md — TaskBoard

## 開工前
- 先讀 `docs/REQUIREMENTS.md` 與 `docs/CONVENTIONS.md`（若尚未建立，依該階段 prompt 指示建立）。
- 命名與結構一律遵守 CONVENTIONS.md，不得自行改名；要改規則先更新 CONVENTIONS.md 並在摘要中說明。

## 專案結構（來自 Visual Studio「React 與 ASP.NET Core」TypeScript 範本，不要重建或搬動）
- `TaskBoard.Server/`：ASP.NET Core Web API（Controllers 風格）。不更動 .NET 版本。
- `taskboard.client/`：React + TypeScript + Vite（`.esproj`，由 SpaProxy 在開發時自動啟動）。
- 前端與後端的資料夾名稱、專案檔、SpaProxy 設定維持範本原樣，除非階段 prompt 明確要求修改。

## 專案原則
- 免費、不接外部服務、不用資料庫與 EF Core。資料用 JSON：`TaskBoard.Server/SeedData/*.json`，
  首次啟動複製到 `TaskBoard.Server/App_Data/`（App_Data 要在 .gitignore）。路徑以 ContentRootPath 為基準。
- 保留 `IRepository<T>` + `JsonFileRepository<T>`。
- 不建測試專案、不建 CI yml、不做小遊戲。
- 開發者需自行安裝 Node.js LTS；README 要寫明。

## 後端規則
- 商業規則一律寫在 Service；Controller 只負責驗證輸入、呼叫 Service、回傳結果。
- API 路徑前綴 `/api`。錯誤用 ProblemDetails，繁體中文訊息。

## 前端規則
- 只用函式元件 + hooks；TypeScript 不使用 `any`；不引入 Redux 或其他全域狀態庫（用 useState / useReducer / Context 即可）。
- 所有呼叫後端的程式只能放在 `src/api/`，元件不得直接寫 fetch。
- 元件與頁面檔案用 PascalCase，hooks 用 `useXxx`。

## 工作方式
- 小修改用局部編輯，不整檔重寫。
- 對話只回報摘要（做了什麼、改了哪些檔、有何疑問），不貼完整程式碼。
- 一個階段只做該階段 prompt 指定的範圍，不提前做後面階段的功能。
- 不確定時停下來問，不要自行假設。
- 套件版本與 React 版本不相容時，停下來回報並提出替代方案，不要硬裝或降版。
- 需要啟動伺服器驗證時，用 `dotnet run --project TaskBoard.Server --launch-profile https`，驗證完要關閉。

## 階段結尾固定動作
1. 後端有變動：`dotnet build` 無錯誤、無新增警告。
2. 前端有變動：在 `taskboard.client/` 執行 `npm run lint` 與 `npm run build`，皆須通過。
3. 依該階段 prompt 的檢查項目實際執行驗證，回報通過/未通過。
4. 更新 `docs/CONVENTIONS.md`（新增的命名、結構、共用元件）。
5. commit → push → 開 PR。

## Git 規則
- 每個功能或階段開一個分支，分支名稱依 prompt 指定。
- 完成後由你自己 push 並開 PR。
- 若環境沒有 `gh` CLI：停下來問我，並附上「PR 標題」與「PR 內文」，讓我貼到 GitHub 網頁。
- merge 與刪除分支一律由我處理，你不要做。
- commit 訊息簡短明確，一個 commit 只做一件事。
