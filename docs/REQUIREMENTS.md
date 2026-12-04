# TaskBoard 需求

專案：TaskBoard，企業內部任務看板（簡化版 Trello）。React + TypeScript 前端，ASP.NET Core Web API 後端。
全域角色：Admin、Member。看板角色：Owner、Editor、Viewer。

## 實體

User、Board、BoardMember、BoardColumn、Card、Label、Milestone、Comment、ActivityLog。

- Id 一律為 int，Repository.Add 時在鎖內自動遞增。
- Board：Name、Description、CreatedAt。BoardMember：BoardId、UserId、Role。
- BoardColumn：BoardId、Name、Order、WipLimit?（null 表示不限）、IsDoneColumn。
- Card：BoardId、ColumnId、Order、Title、Description、Priority（Low/Medium/High/Urgent）、StartDate?、DueDate?（只有日期）、
  AssigneeId?（主要負責人）、CollaboratorIds（int 清單）、PredecessorIds（int 清單）、MilestoneId?、
  LabelIds（int 清單）、IsArchived、CompletedAt?、CreatedAt、UpdatedAt、Version（int）。
- Label：BoardId、Name、Color。Milestone：BoardId、Name、DueDate。Comment：CardId、AuthorId、Content、CreatedAt。
- ActivityLog：BoardId、CardId?、ActorId、Type、Description、CreatedAt。

## 核心商業規則

- **B1 可見性**：看板只有成員看得到；Admin 對所有看板等同 Owner。
- **B2 看板角色**：Owner 可管理成員、看板設定、欄位、標籤、里程碑、刪除看板；
  Editor 可新增/編輯/移動/封存卡片與留言；Viewer 唯讀。
- **B3 欄位**：建立看板時預設「待辦」「進行中」「完成」三欄，可在建立時一併調整（並設定成員、標籤、里程碑）；
  完成欄恰一個，IsDoneColumn=true 且 WipLimit 必須為 null。
  欄位內「未封存卡片數」達 WipLimit 時，不可再新增或移入卡片。欄位內無任何卡片（含已封存）才可刪除。
- **B4 卡片**：Title 去除前後空白後 1~100 字；Description 最多 2000 字；主要負責人與協作者必須是該看板成員，
  有協作者必須有主要負責人，協作者不含主要負責人；StartDate 不可晚於 DueDate；標籤必須屬於同一看板。
  成員移出看板時自卡片移除，主要負責人由第一位協作者遞補。
- **B5 移動**：可跨欄或同欄改順序，同欄內 Order 保持連續；移入 IsDoneColumn 時 CompletedAt=現在，移出時清除。
- **B6 逾期**：DueDate 早於今天，且卡片不在完成欄、未封存 → IsOverdue=true（回傳時計算，不存檔）。
- **B7 封存**：已封存卡片不可編輯、移動、留言；Owner/Editor 可封存與還原；還原時受 B3 WIP 限制。
- **B8 留言**：Owner/Editor 可留言，內容 1~500 字；刪除限留言者本人，或 Owner/Admin。
- **B9 活動紀錄**：建立卡片、移動、指派變更、到期日變更、封存/還原、新增留言，都要寫入 ActivityLog。
- **B10 樂觀鎖**：更新與移動卡片的請求必須帶 Version；與目前不符回 409 並附最新卡片；成功時 Version+1。
- **B11 標籤**：屬於看板；名稱 1~20 字且同看板內不重複（不分大小寫）；刪除標籤時同步從卡片移除。
- **B12 前置任務與里程碑**：前置任務限同看板的其他卡片、不可形成循環，不可新增已封存卡片為前置任務。
  里程碑屬於看板，名稱 1~30 字且同看板不重複；刪除時同步清除卡片上的設定。
- **B13 落後分析**：只看未封存卡片，沿「未完成」的前置任務往上追。依序判定：逾期且上游無逾期＝延遲源頭；
  逾期且上游有逾期＝被前置拖累；未逾期但上游有逾期＝有延遲風險；開始日期早於未完成前置任務的到期日＝排程衝突。
  依人彙總以主要負責人計。里程碑狀態：無卡片、全部完成＝已達成、日期已過＝已逾期、
  有卡片逾期／受前置延遲／到期日晚於里程碑＝有風險，其餘＝進度正常。
