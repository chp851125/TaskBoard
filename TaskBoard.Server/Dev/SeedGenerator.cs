using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dev;

public class SeedDataSet
{
    public List<User> Users { get; set; } = [];
    public List<Board> Boards { get; set; } = [];
    public List<BoardMember> BoardMembers { get; set; } = [];
    public List<BoardColumn> BoardColumns { get; set; } = [];
    public List<Card> Cards { get; set; } = [];
    public List<Label> Labels { get; set; } = [];
    public List<Milestone> Milestones { get; set; } = [];
    public List<Comment> Comments { get; set; } = [];
    public List<ActivityLog> ActivityLogs { get; set; } = [];
}

/// <summary>
/// 產生 Mock 資料（僅 Development 註冊）。日期全部相對「執行當天（UTC）」計算，不寫死。
/// 產生結果是確定性的（無亂數），方便驗證。
/// </summary>
public static class SeedGenerator
{
    public const string MockPassword = "Taskboard123!";

    // 一般成員帳號數（member1~N）。最後一位刻意不加入任何看板，用來檢視空白狀態。
    private const int MemberCount = 6;

    private static readonly string[] AdminNames = ["管理員1", "管理員2", "管理員3"];

    // 欄位：名稱、WipLimit、是否完成欄
    private record ColumnTemplate(string Name, int? Wip, bool Done);

    // 卡片範本：欄位索引、優先級、到期日偏移（天，null=無）、封存、指派（看板成員索引，-1=未指派）、標籤索引
    private record CardTemplate(int Col, CardPriority Priority, int? DueOffset, bool Archived, int Assignee, int[] Labels, string Title, string Detail);

    // 里程碑：名稱、日期偏移（天）、所屬卡片範本索引
    private record MilestoneTemplate(string Name, int DueOffset, int[] Cards);

    // 前置任務鏈（依序前一張是後一張的前置任務）、協作者（看板成員索引，不可含主要負責人）、里程碑；皆用卡片範本索引。
    private record ScheduleTemplate(int[][] Chains, (int Card, int[] Members)[] Collaborators, MilestoneTemplate[] Milestones);

    // 順序與 BoardTemplates 相同。
    private static readonly ScheduleTemplate[] ScheduleTemplates =
    [
        new([[0, 1, 2, 14], [5, 6, 7]],
            [(2, [0, 3]), (5, [3]), (6, [0, 3]), (9, [1])],
            [new("版本上線", 4, [2, 5, 6, 7]), new("使用文件完成", 20, [14, 15])]),
        new([[5, 2, 3, 4]],
            [(3, [3]), (4, [1]), (6, [3])],
            [new("活動開跑", 5, [2, 3, 4]), new("回饋貼文發佈", -5, [8])]),
        new([[3, 4]],
            [(0, [0]), (6, [1])],
            [new("辦公室整備", 12, [2, 7])]),
        new([[2, 4]],
            [(2, [1])],
            [new("知識庫更新", 15, [5])]),
        new([[4, 2, 3]],
            [(2, [1])],
            []),
    ];

    // 留言：卡片範本索引、作者（看板成員索引，須為 Owner / Editor）、內容
    private record CommentTemplate(int Card, int Author, string Content);

    // 成員：member 使用者索引（0-based，對應 member1~6）與看板角色。第一位須為 Owner、第二位須為 Editor。
    private record BoardTemplate(
        string Name, string Description, (int User, BoardRole Role)[] Members, (string Name, string Color)[] Labels,
        ColumnTemplate[] Columns, CardTemplate[] Cards, CommentTemplate[] Comments);

    private static ColumnTemplate[] StandardColumns(string todo, string doing, string review, string done, int doingWip, int reviewWip) =>
        [new(todo, null, false), new(doing, doingWip, false), new(review, reviewWip, false), new(done, null, true)];

    private const CardPriority Low = CardPriority.Low, Medium = CardPriority.Medium, High = CardPriority.High, Urgent = CardPriority.Urgent;

    private static readonly BoardTemplate[] BoardTemplates =
    [
        new("產品開發", "新功能規劃與開發進度",
            [(0, BoardRole.Owner), (1, BoardRole.Editor), (2, BoardRole.Viewer), (3, BoardRole.Editor)],
            [("Bug", "#e5484d"), ("功能", "#3e63dd"), ("文件", "#30a46c")],
            StandardColumns("待辦", "進行中", "審查中", "完成", 3, 4),
            [
                new(0, Low,    -3,   false, -1, [2],    "整理舊文件", "盤點共用資料夾中過期的規格文件，決定保留或封存。"),
                new(0, Medium,  0,   false,  0, [1],    "撰寫需求規格", "彙整訪談結果，完成下一版本的需求規格初稿。"),
                new(0, High,    5,   false,  1, [1, 2], "規劃下季路線圖", "排出下季主要功能的優先順序與里程碑。"),
                new(0, Urgent,  null, false, -1, [0],   "修復登入異常", "部分使用者反映登入後被導回登入頁，需找出重現步驟。"),
                new(0, Medium, -10,  true,  -1, [],     "舊專案清理", "移除已下線專案留下的設定。"),
                new(1, High,   -2,   false,  0, [0],    "修正報表錯誤", "月報表的合計欄位在跨月時計算錯誤。"),
                new(1, Urgent,  0,   false,  1, [1],    "客戶展示準備", "準備展示環境、示範資料與簡報流程。"),
                new(1, Medium,  3,   false,  3, [],     "整合外部通知", "設計通知事件清單與發送時機。"),
                new(1, Low,     null, true,   0, [2],   "舊版介面調整", "舊版畫面的小幅修正，已改由新版處理。"),
                new(2, Medium,  10,  false,  3, [1],    "審查設計稿", "確認新版看板畫面的互動與版面。"),
                new(2, Low,     null, false, -1, [],    "確認測試計畫", "列出本次版本需要回歸測試的範圍。"),
                new(3, High,   -4,   false,  1, [0],    "上線前檢查表", "部署前的設定、備份與回復步驟確認。"),
                new(3, Low,     2,   false, -1, [2],    "更新部署說明", "補上新環境的部署步驟。"),
                new(3, Medium,  null, true,   0, [],    "年度回顧整理", "整理年度開發成果。"),
                new(0, High,    12,  false,  3, [1],    "匯出功能設計", "支援將看板卡片匯出成試算表。"),
                new(0, Medium,  18,  false,  2, [2],    "撰寫使用手冊", "給新進同仁的操作說明。"),
            ],
            [
                new(0, 0, "舊文件清單已放在共用資料夾，請協助確認哪些可以封存。"),
                new(1, 1, "訪談紀錄整理好了，今天可以開始寫初稿。"),
                new(2, 0, "路線圖下週一的會議上討論。"),
                new(5, 3, "重現步驟找到了，是跨月的日期區間造成的。"),
                new(6, 1, "展示環境已備妥，剩下示範資料。"),
            ]),

        new("行銷活動", "季度行銷活動籌備",
            [(1, BoardRole.Owner), (2, BoardRole.Editor), (0, BoardRole.Viewer), (4, BoardRole.Editor)],
            [("社群", "#8e4ec6"), ("廣告", "#f76b15"), ("活動", "#0090ff")],
            StandardColumns("構想", "製作中", "待核准", "已發佈", 3, 2),
            [
                new(0, Medium,  7,   false,  3, [0],    "社群貼文行事曆", "排定下個月每週的貼文主題。"),
                new(0, Low,     21,  false, -1, [2],    "春季講座構想", "收集講座主題與可邀請的講者。"),
                new(0, High,    -1,  false,  1, [1],    "廣告預算試算", "比較三種投放組合的預估成效。"),
                new(1, Urgent,  1,   false,  1, [1],    "主視覺設計", "完成活動主視覺與各尺寸延伸。"),
                new(1, High,    4,   false,  3, [2],    "報名頁文案", "撰寫活動報名頁的標題與說明。"),
                new(1, Medium, -6,   false,  0, [0],    "短影音腳本", "三支三十秒短影音的腳本。"),
                new(2, High,    0,   false,  1, [1],    "新聞稿定稿", "等待主管確認最後版本。"),
                new(2, Medium,  6,   false,  3, [2],    "贈品採購確認", "確認數量、交期與費用。"),
                new(3, Medium, -8,   false,  3, [0],    "年末回饋貼文", "年末回饋活動的公告貼文。"),
                new(3, Low,    -5,   false,  1, [2],    "上季成效報告", "彙整上季活動的觸及與報名數字。"),
                new(3, Low,     null, true,  -1, [],    "舊版型錄下架", "移除過期的產品型錄連結。"),
            ],
            [
                new(3, 1, "主視覺第二版已上傳，請看配色。"),
                new(4, 3, "文案初稿完成，等主視覺定案後調整。"),
                new(6, 1, "法務已回覆，今天可以定稿。"),
            ]),

        new("內部營運", "行政與流程改善事項",
            [(2, BoardRole.Owner), (0, BoardRole.Editor), (1, BoardRole.Viewer), (4, BoardRole.Viewer)],
            [("採購", "#d6409f"), ("流程", "#12a594"), ("設備", "#ad7f58")],
            StandardColumns("待處理", "處理中", "待確認", "已結案", 3, 4),
            [
                new(0, Medium,  2,   false,  1, [1],    "簡化請款流程", "減少紙本簽核關卡。"),
                new(0, Low,     null, false, -1, [2],   "會議室設備盤點", "清點投影機、線材與遙控器。"),
                new(0, High,    9,   false,  0, [0],    "辦公椅採購", "彙整各部門需求並詢價。"),
                new(1, Urgent, -3,   false,  1, [2],    "網路交換器汰換", "三樓交換器經常斷線。"),
                new(1, Medium,  5,   false,  0, [1],    "新人到職清單", "整理帳號、設備與教育訓練項目。"),
                new(1, Medium,  15,  false, -1, [0],    "文具年度合約", "比較供應商報價。"),
                new(2, High,    1,   false,  0, [1],    "消防演練規劃", "確認日期與疏散路線。"),
                new(3, Low,    -12,  false,  1, [2],    "印表機維修", "更換滾輪並測試。"),
                new(3, Medium, -2,   false,  0, [1],    "門禁名單更新", "移除離職人員的門禁權限。"),
            ],
            [
                new(0, 1, "目前有兩個關卡可以合併，我先畫流程圖。"),
                new(3, 0, "廠商可以週五到場更換。"),
            ]),

        new("客服支援", "客戶問題追蹤與知識庫維護",
            [(3, BoardRole.Owner), (4, BoardRole.Editor), (0, BoardRole.Viewer)],
            [("客訴", "#e5484d"), ("詢問", "#3e63dd"), ("知識庫", "#30a46c")],
            StandardColumns("新進件", "處理中", "等待客戶", "已解決", 4, 3),
            [
                new(0, Urgent,  0,   false, -1, [0],    "付款頁面無法開啟", "客戶回報付款頁面空白。"),
                new(0, Medium,  3,   false,  1, [1],    "發票抬頭修改", "客戶需要更換發票抬頭。"),
                new(1, High,   -1,   false,  0, [0],    "出貨延遲說明", "整理延遲原因並回覆客戶。"),
                new(1, Medium,  2,   false,  1, [1],    "帳號合併申請", "客戶有兩組帳號需要合併。"),
                new(1, High,    4,   false,  0, [0],    "退款進度追蹤", "確認財務端的退款狀態。"),
                new(1, Low,     8,   false,  1, [2],    "常見問題改寫", "更新最常被詢問的十個問題。"),
                new(2, Medium, -7,   false,  0, [1],    "補寄配件確認", "等待客戶回覆收件地址。"),
                new(3, Low,    -9,   false,  1, [2],    "密碼重設教學", "新增圖文教學。"),
                new(3, High,   -3,   false,  0, [0],    "重複扣款處理", "已完成退款並通知客戶。"),
            ],
            [
                new(2, 0, "已先致電客戶說明，書面回覆今天寄出。"),
                new(6, 1, "三天沒有回覆，明天再提醒一次。"),
            ]),

        new("人資招募", "職缺招募與面試安排",
            [(4, BoardRole.Owner), (3, BoardRole.Editor), (1, BoardRole.Viewer)],
            [("工程", "#3e63dd"), ("設計", "#8e4ec6"), ("行政", "#ad7f58")],
            StandardColumns("待篩選", "面試中", "錄取評估", "已到職", 5, 3),
            [
                new(0, Medium,  6,   false,  1, [0],    "後端工程師履歷", "本週收到的履歷初步篩選。"),
                new(0, Low,     14,  false, -1, [2],    "行政助理職缺公告", "撰寫職缺內容並刊登。"),
                new(1, High,    1,   false,  0, [1],    "設計師二面安排", "協調主管與應徵者時間。"),
                new(1, Medium,  8,   false,  1, [0],    "實習生面試", "三位實習生的面試排程。"),
                new(2, High,   -2,   false,  0, [0],    "薪資條件確認", "與用人主管確認核薪範圍。"),
                new(3, Low,    -6,   false,  1, [2],    "到職文件歸檔", "收齊並歸檔到職文件。"),
            ],
            [
                new(2, 0, "應徵者週四下午可以。"),
            ]),
    ];

    public static SeedDataSet Generate(DateTime? nowUtc = null)
    {
        var now = nowUtc ?? DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var set = new SeedDataSet();

        // 使用者：Admin 3、Member 6，密碼統一。Admin 在前，Id 1~3；Member Id 4 起。
        var id = 1;
        User AddUser(string username, string displayName, GlobalRole role)
        {
            var user = new User
            {
                Id = id++, Username = username, DisplayName = displayName,
                PasswordHash = PasswordHasher.Hash(MockPassword), Role = role, CreatedAt = now.AddDays(-60)
            };
            set.Users.Add(user);
            return user;
        }
        for (var i = 0; i < AdminNames.Length; i++) AddUser($"admin{i + 1}", AdminNames[i], GlobalRole.Admin);
        var members = Enumerable.Range(1, MemberCount)
            .Select(i => AddUser($"member{i}", $"成員{i}", GlobalRole.Member))
            .ToList();

        int boardId = 0, memberId = 0, columnId = 0, cardId = 0, labelId = 0, milestoneId = 0, commentId = 0, logId = 0;

        for (var b = 0; b < BoardTemplates.Length; b++)
        {
            var template = BoardTemplates[b];
            var board = new Board
            {
                Id = ++boardId, Name = template.Name, Description = template.Description,
                CreatedAt = now.AddDays(-30 - b)
            };
            set.Boards.Add(board);

            // 看板成員（Admin 不是成員，驗證 B1）。指派與留言作者的索引對應這份清單。
            var boardMemberUsers = new List<User>();
            foreach (var (userIndex, role) in template.Members)
            {
                var user = members[userIndex];
                boardMemberUsers.Add(user);
                set.BoardMembers.Add(new BoardMember { Id = ++memberId, BoardId = board.Id, UserId = user.Id, Role = role });
            }
            var owner = boardMemberUsers[0];
            var editor = boardMemberUsers[1];

            // 標籤
            var labels = template.Labels.Select(l => new Label { Id = ++labelId, BoardId = board.Id, Name = l.Name, Color = l.Color }).ToList();
            set.Labels.AddRange(labels);

            // 欄位（Order 從 0 連續）
            var columns = template.Columns.Select((c, order) => new BoardColumn
            {
                Id = ++columnId, BoardId = board.Id, Name = c.Name, Order = order, WipLimit = c.Wip, IsDoneColumn = c.Done
            }).ToList();
            set.BoardColumns.AddRange(columns);

            // 卡片（同欄 Order 從 0 連續，含已封存卡片）
            var orderInColumn = new int[columns.Count];
            var boardCards = new List<Card>();
            for (var t = 0; t < template.Cards.Length; t++)
            {
                var tpl = template.Cards[t];
                var column = columns[tpl.Col];
                var created = now.AddDays(-14 + t % 5);
                DateTime? completedAt = column.IsDoneColumn ? now.AddDays(-1 - t % 6).AddHours(-b) : null;
                var card = new Card
                {
                    Id = ++cardId, BoardId = board.Id, ColumnId = column.Id, Order = orderInColumn[tpl.Col]++,
                    Title = tpl.Title, Description = tpl.Detail,
                    Priority = tpl.Priority,
                    DueDate = tpl.DueOffset is { } off ? today.AddDays(off) : null,
                    AssigneeId = tpl.Assignee < 0 ? null : boardMemberUsers[tpl.Assignee].Id,
                    LabelIds = tpl.Labels.Select(i => labels[i].Id).ToList(),
                    IsArchived = tpl.Archived,
                    CompletedAt = completedAt,
                    CreatedAt = created, UpdatedAt = now.AddDays(-1), Version = 1
                };
                boardCards.Add(card);
            }
            ApplySchedule(set, ScheduleTemplates[b], board.Id, boardCards, boardMemberUsers, today, ref milestoneId);
            set.Cards.AddRange(boardCards);

            // 活動紀錄 + 留言
            void Log(Card card, User actor, ActivityType type, string text, DateTime at) =>
                set.ActivityLogs.Add(new ActivityLog
                {
                    Id = ++logId, BoardId = board.Id, CardId = card.Id, ActorId = actor.Id,
                    Type = type, Description = text, CreatedAt = at
                });

            foreach (var card in boardCards)
                Log(card, owner, ActivityType.CardCreated, $"建立了卡片『{card.Title}』", card.CreatedAt);
            foreach (var card in boardCards.Where(c => c.CompletedAt is not null))
                Log(card, editor, ActivityType.CardMoved, $"將卡片『{card.Title}』移到『{columns[^1].Name}』", card.CompletedAt!.Value);
            foreach (var card in boardCards.Where(c => c.IsArchived))
                Log(card, owner, ActivityType.CardArchived, $"封存了卡片『{card.Title}』", now.AddDays(-2));
            foreach (var card in boardCards.Where(c => c.AssigneeId is not null).Take(2))
                Log(card, editor, ActivityType.AssigneeChanged,
                    $"將卡片『{card.Title}』指派給『{members.First(m => m.Id == card.AssigneeId).DisplayName}』", now.AddDays(-3));
            Log(boardCards[0], editor, ActivityType.DueDateChanged,
                $"將卡片『{boardCards[0].Title}』的到期日設為 {boardCards[0].DueDate:yyyy-MM-dd}", now.AddDays(-3));
            Log(boardCards[0], owner, ActivityType.CardRestored, $"還原了卡片『{boardCards[0].Title}』", now.AddDays(-2));

            for (var k = 0; k < template.Comments.Length; k++)
            {
                var comment = template.Comments[k];
                var card = boardCards[comment.Card];
                var author = boardMemberUsers[comment.Author];
                var at = now.AddHours(-30 + k * 3 + b);
                set.Comments.Add(new Comment
                {
                    Id = ++commentId, CardId = card.Id, AuthorId = author.Id, Content = comment.Content, CreatedAt = at
                });
                Log(card, author, ActivityType.CommentAdded, $"在卡片『{card.Title}』新增了留言", at);
            }
        }

        // 一般修改紀錄放在所有看板之後產生，讓既有紀錄的 Id 不變。
        foreach (var board in set.Boards)
        {
            var card = set.Cards.First(c => c.BoardId == board.Id);
            var editorId = set.BoardMembers.First(m => m.BoardId == board.Id && m.Role == BoardRole.Editor).UserId;
            set.ActivityLogs.Add(new ActivityLog
            {
                Id = ++logId, BoardId = board.Id, CardId = card.Id, ActorId = editorId,
                Type = ActivityType.CardUpdated, Description = $"更新了卡片『{card.Title}』的描述",
                CreatedAt = now.AddDays(-1)
            });
        }

        return set;
    }

    /// <summary>補上協作者、前置任務、開始日期與里程碑。</summary>
    private static void ApplySchedule(
        SeedDataSet set, ScheduleTemplate schedule, int boardId, List<Card> boardCards, List<User> boardMembers,
        DateOnly today, ref int milestoneId)
    {
        foreach (var (index, memberIndexes) in schedule.Collaborators)
            boardCards[index].CollaboratorIds = memberIndexes.Select(i => boardMembers[i].Id).ToList();

        foreach (var chain in schedule.Chains)
            for (var i = 1; i < chain.Length; i++)
                boardCards[chain[i]].PredecessorIds.Add(boardCards[chain[i - 1]].Id);

        // 開始日期：到期日往前推幾天；有前置任務時排在前置任務到期的隔天（不晚於自己的到期日）。
        for (var t = 0; t < boardCards.Count; t++)
        {
            var card = boardCards[t];
            if (card.DueDate is not { } due) continue;
            var predecessorDue = boardCards.Where(c => card.PredecessorIds.Contains(c.Id)).Max(c => c.DueDate);
            var start = predecessorDue is { } previous ? previous.AddDays(1) : due.AddDays(-(3 + t % 5));
            card.StartDate = start > due ? due : start;
        }

        foreach (var template in schedule.Milestones)
        {
            var milestone = new Milestone
            {
                Id = ++milestoneId, BoardId = boardId, Name = template.Name, DueDate = today.AddDays(template.DueOffset)
            };
            set.Milestones.Add(milestone);
            foreach (var index in template.Cards) boardCards[index].MilestoneId = milestone.Id;
        }
    }
}
