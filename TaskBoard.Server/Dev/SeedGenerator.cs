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

    private static readonly string[] BoardNames = ["產品開發", "行銷活動", "內部營運"];
    private static readonly string[] BoardDescriptions =
        ["新功能規劃與開發進度", "季度行銷活動籌備", "行政與流程改善事項"];

    // 每個看板的成員（Owner, Editor, Viewer）使用的 Member 使用者索引（0-based，對應 member1~3）。
    private static readonly int[][] BoardRoleUsers = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];

    private static readonly (string Name, string Color)[] LabelDefs =
        [("Bug", "#e5484d"), ("功能", "#3e63dd"), ("文件", "#30a46c")];

    // 欄位：名稱、WipLimit、是否完成欄
    private static readonly (string Name, int? Wip, bool Done)[] ColumnDefs =
        [("待辦", null, false), ("進行中", 3, false), ("審查中", 4, false), ("完成", null, true)];

    // 卡片範本：欄位索引、優先級、到期日偏移（天，null=無）、封存、指派（Member 索引 0~2，-1=未指派）、標籤索引
    private record CardTemplate(int Col, CardPriority Priority, int? DueOffset, bool Archived, int Assignee, int[] Labels, string Title);

    private static readonly CardTemplate[] Templates =
    [
        new(0, CardPriority.Low,    -3,   false, -1, [2],    "整理舊文件"),
        new(0, CardPriority.Medium,  0,   false,  0, [1],    "撰寫需求規格"),
        new(0, CardPriority.High,    5,   false,  1, [1, 2], "規劃下季路線圖"),
        new(0, CardPriority.Urgent,  null, false, -1, [0],   "修復登入異常"),
        new(0, CardPriority.Medium, -10,  true,  -1, [],     "舊專案清理"),
        new(1, CardPriority.High,   -2,   false,  0, [0],    "修正報表錯誤"),
        new(1, CardPriority.Urgent,  0,   false,  1, [1],    "客戶展示準備"),
        new(1, CardPriority.Medium,  3,   false,  2, [],     "整合外部通知"),
        new(1, CardPriority.Low,     null, true,   0, [2],   "舊版介面調整"),
        new(2, CardPriority.Medium,  10,  false,  2, [1],    "審查設計稿"),
        new(2, CardPriority.Low,     null, false, -1, [],    "確認測試計畫"),
        new(3, CardPriority.High,   -4,   false,  1, [0],    "上線前檢查表"),
        new(3, CardPriority.Low,     2,   false, -1, [2],    "更新部署說明"),
        new(3, CardPriority.Medium,  null, true,   0, [],    "年度回顧整理"),
    ];

    public static SeedDataSet Generate(DateTime? nowUtc = null)
    {
        var now = nowUtc ?? DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var set = new SeedDataSet();

        // 使用者：Admin 3、Member 3，密碼統一。
        var id = 1;
        foreach (var (prefix, role, label) in new[] { ("admin", GlobalRole.Admin, "管理員"), ("member", GlobalRole.Member, "成員") })
        {
            for (var i = 1; i <= 3; i++)
            {
                set.Users.Add(new User
                {
                    Id = id++,
                    Username = $"{prefix}{i}",
                    DisplayName = $"{label}{i}",
                    PasswordHash = PasswordHasher.Hash(MockPassword),
                    Role = role,
                    CreatedAt = now.AddDays(-60)
                });
            }
        }
        var members = set.Users.Where(u => u.Role == GlobalRole.Member).ToList();

        int boardId = 0, memberId = 0, columnId = 0, cardId = 0, labelId = 0, commentId = 0, logId = 0;

        for (var b = 0; b < BoardNames.Length; b++)
        {
            var board = new Board
            {
                Id = ++boardId, Name = BoardNames[b], Description = BoardDescriptions[b],
                CreatedAt = now.AddDays(-30 - b)
            };
            set.Boards.Add(board);

            // 看板成員：每個看板 Owner / Editor / Viewer 各一人（Admin 不是成員，驗證 B1）。
            var roles = new[] { BoardRole.Owner, BoardRole.Editor, BoardRole.Viewer };
            var roleUser = new Dictionary<BoardRole, User>();
            for (var r = 0; r < 3; r++)
            {
                var user = members[BoardRoleUsers[b][r]];
                roleUser[roles[r]] = user;
                set.BoardMembers.Add(new BoardMember { Id = ++memberId, BoardId = board.Id, UserId = user.Id, Role = roles[r] });
            }
            var owner = roleUser[BoardRole.Owner];
            var editor = roleUser[BoardRole.Editor];
            var boardMemberUsers = roles.Select(r => roleUser[r]).ToList();
            // 指派索引 0~2 對應「該看板的 Owner / Editor / Viewer」，一律是看板成員。
            User? AssigneeOf(int idx) => idx < 0 ? null : boardMemberUsers[idx];

            // 標籤
            var labels = LabelDefs.Select(l => new Label { Id = ++labelId, BoardId = board.Id, Name = l.Name, Color = l.Color }).ToList();
            set.Labels.AddRange(labels);

            // 欄位（Order 從 0 連續）
            var columns = new List<BoardColumn>();
            for (var c = 0; c < ColumnDefs.Length; c++)
            {
                columns.Add(new BoardColumn
                {
                    Id = ++columnId, BoardId = board.Id, Name = ColumnDefs[c].Name, Order = c,
                    WipLimit = ColumnDefs[c].Wip, IsDoneColumn = ColumnDefs[c].Done
                });
            }
            set.BoardColumns.AddRange(columns);

            // 卡片（同欄 Order 從 0 連續，含已封存卡片）
            var orderInColumn = new int[columns.Count];
            var boardCards = new List<Card>();
            for (var t = 0; t < Templates.Length; t++)
            {
                var tpl = Templates[t];
                var column = columns[tpl.Col];
                var created = now.AddDays(-14 + t % 5);
                var card = new Card
                {
                    Id = ++cardId, BoardId = board.Id, ColumnId = column.Id, Order = orderInColumn[tpl.Col]++,
                    Title = tpl.Title, Description = $"{board.Name}：{tpl.Title}的詳細說明。",
                    Priority = tpl.Priority,
                    DueDate = tpl.DueOffset is { } off ? today.AddDays(off) : null,
                    AssigneeId = AssigneeOf(tpl.Assignee)?.Id,
                    LabelIds = tpl.Labels.Select(i => labels[i].Id).ToList(),
                    IsArchived = tpl.Archived,
                    CompletedAt = column.IsDoneColumn ? now.AddDays(-1 - t % 3) : null,
                    CreatedAt = created, UpdatedAt = now.AddDays(-1), Version = 1
                };
                boardCards.Add(card);
            }
            set.Cards.AddRange(boardCards);

            // 活動紀錄 + 留言
            void Log(Card? card, User actor, ActivityType type, string text, DateTime at) =>
                set.ActivityLogs.Add(new ActivityLog
                {
                    Id = ++logId, BoardId = board.Id, CardId = card?.Id, ActorId = actor.Id,
                    Type = type, Description = text, CreatedAt = at
                });

            foreach (var card in boardCards)
                Log(card, owner, ActivityType.CardCreated, $"建立卡片「{card.Title}」", card.CreatedAt);
            foreach (var card in boardCards.Where(c => c.CompletedAt is not null))
                Log(card, editor, ActivityType.CardMoved, $"將卡片「{card.Title}」移至「完成」", card.CompletedAt!.Value);
            foreach (var card in boardCards.Where(c => c.IsArchived))
                Log(card, owner, ActivityType.CardArchived, $"封存卡片「{card.Title}」", now.AddDays(-2));
            foreach (var card in boardCards.Where(c => c.AssigneeId is not null).Take(2))
                Log(card, editor, ActivityType.AssigneeChanged, $"變更卡片「{card.Title}」的指派人", now.AddDays(-3));
            Log(boardCards[0], editor, ActivityType.DueDateChanged, $"變更卡片「{boardCards[0].Title}」的到期日", now.AddDays(-3));
            Log(boardCards[0], owner, ActivityType.CardRestored, $"還原卡片「{boardCards[0].Title}」", now.AddDays(-2));

            // 留言：只留在未封存卡片，作者為 Owner/Editor
            var commentTargets = boardCards.Where(c => !c.IsArchived).Take(3).ToList();
            for (var k = 0; k < commentTargets.Count; k++)
            {
                var author = k % 2 == 0 ? owner : editor;
                var at = now.AddHours(-30 + k);
                set.Comments.Add(new Comment
                {
                    Id = ++commentId, CardId = commentTargets[k].Id, AuthorId = author.Id,
                    Content = $"這是第 {k + 1} 則留言：請確認「{commentTargets[k].Title}」的進度。", CreatedAt = at
                });
                Log(commentTargets[k], author, ActivityType.CommentAdded, $"在卡片「{commentTargets[k].Title}」新增留言", at);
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
                Type = ActivityType.CardUpdated, Description = $"更新卡片「{card.Title}」的描述",
                CreatedAt = now.AddDays(-1)
            });
        }

        return set;
    }
}
