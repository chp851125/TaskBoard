using TaskBoard.Server.Models;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Dev;

public record SeedCheck(string Name, bool Passed, string Detail);

public record SeedVerifyReport(bool Passed, IReadOnlyList<SeedCheck> Checks);

/// <summary>驗證 Mock 資料：外鍵、各情況筆數（至少 3）、日期相對今天、業務規則一致性。</summary>
public static class SeedVerifier
{
    private const int MinPerCase = 3;

    public static SeedVerifyReport Verify(SeedDataSet d, DateTime? nowUtc = null)
    {
        var now = nowUtc ?? DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var checks = new List<SeedCheck>();

        void Add(string name, bool ok, string detail = "") => checks.Add(new SeedCheck(name, ok, ok ? "OK" : detail));
        void AtLeast(string name, int count) => Add($"{name} ≥ {MinPerCase}", count >= MinPerCase, $"實際 {count} 筆");
        void Fk(string name, IEnumerable<int> values, IEnumerable<int> ids)
        {
            var set = ids.ToHashSet();
            var bad = values.Where(v => !set.Contains(v)).Distinct().ToList();
            Add($"外鍵：{name}", bad.Count == 0, $"不存在的 Id：{string.Join(",", bad)}");
        }

        // 唯一 Id
        Add("Id 唯一", new[] { d.Users.Select(x => x.Id), d.Boards.Select(x => x.Id), d.BoardMembers.Select(x => x.Id),
            d.BoardColumns.Select(x => x.Id), d.Cards.Select(x => x.Id), d.Labels.Select(x => x.Id),
            d.Comments.Select(x => x.Id), d.ActivityLogs.Select(x => x.Id), d.Milestones.Select(x => x.Id) }
            .All(ids => ids.Distinct().Count() == ids.Count()), "有重複的 Id");

        // 外鍵
        var userIds = d.Users.Select(u => u.Id).ToList();
        var boardIds = d.Boards.Select(b => b.Id).ToList();
        var cardIds = d.Cards.Select(c => c.Id).ToList();
        Fk("BoardMember.BoardId", d.BoardMembers.Select(x => x.BoardId), boardIds);
        Fk("BoardMember.UserId", d.BoardMembers.Select(x => x.UserId), userIds);
        Fk("BoardColumn.BoardId", d.BoardColumns.Select(x => x.BoardId), boardIds);
        Fk("Card.BoardId", d.Cards.Select(x => x.BoardId), boardIds);
        Fk("Card.ColumnId", d.Cards.Select(x => x.ColumnId), d.BoardColumns.Select(x => x.Id));
        Fk("Card.AssigneeId", d.Cards.Where(x => x.AssigneeId is not null).Select(x => x.AssigneeId!.Value), userIds);
        Fk("Card.LabelIds", d.Cards.SelectMany(x => x.LabelIds), d.Labels.Select(x => x.Id));
        Fk("Label.BoardId", d.Labels.Select(x => x.BoardId), boardIds);
        Fk("Milestone.BoardId", d.Milestones.Select(x => x.BoardId), boardIds);
        Fk("Card.CollaboratorIds", d.Cards.SelectMany(x => x.CollaboratorIds), userIds);
        Fk("Card.PredecessorIds", d.Cards.SelectMany(x => x.PredecessorIds), cardIds);
        Fk("Card.MilestoneId", d.Cards.Where(x => x.MilestoneId is not null).Select(x => x.MilestoneId!.Value), d.Milestones.Select(x => x.Id));
        Fk("Comment.CardId", d.Comments.Select(x => x.CardId), cardIds);
        Fk("Comment.AuthorId", d.Comments.Select(x => x.AuthorId), userIds);
        Fk("ActivityLog.BoardId", d.ActivityLogs.Select(x => x.BoardId), boardIds);
        Fk("ActivityLog.CardId", d.ActivityLogs.Where(x => x.CardId is not null).Select(x => x.CardId!.Value), cardIds);
        Fk("ActivityLog.ActorId", d.ActivityLogs.Select(x => x.ActorId), userIds);

        // 一致性：卡片的欄位 / 標籤 / 活動紀錄卡片都屬於同一看板
        var columnBoard = d.BoardColumns.ToDictionary(c => c.Id, c => c.BoardId);
        var labelBoard = d.Labels.ToDictionary(l => l.Id, l => l.BoardId);
        var cardBoard = d.Cards.ToDictionary(c => c.Id, c => c.BoardId);
        Add("卡片的欄位屬於同一看板", d.Cards.All(c => columnBoard.GetValueOrDefault(c.ColumnId) == c.BoardId), "有卡片的欄位屬於別的看板");
        Add("卡片標籤屬於同一看板（B4）", d.Cards.All(c => c.LabelIds.All(l => labelBoard.GetValueOrDefault(l) == c.BoardId)), "有跨看板標籤");
        Add("活動紀錄的卡片屬於同一看板", d.ActivityLogs.All(a => a.CardId is null || cardBoard.GetValueOrDefault(a.CardId.Value) == a.BoardId), "有跨看板活動紀錄");

        // 指派人都是該看板成員（B4）
        var memberSet = d.BoardMembers.Select(m => (m.BoardId, m.UserId)).ToHashSet();
        Add("指派人是該看板成員（B4）", d.Cards.All(c => c.AssigneeId is null || memberSet.Contains((c.BoardId, c.AssigneeId.Value))), "有指派給非成員");

        Add("協作者是看板成員、不含主要負責人且有主要負責人（B4）", d.Cards.All(c => c.CollaboratorIds.Count == 0
            || (c.AssigneeId is { } primary && !c.CollaboratorIds.Contains(primary)
                && c.CollaboratorIds.All(u => memberSet.Contains((c.BoardId, u))))), "協作者違反規則");
        var graph = d.Cards.ToDictionary(c => c.Id, c => c.PredecessorIds);
        Add("前置任務屬於同一看板且無循環（B12）", d.Cards.All(c => c.PredecessorIds.All(p => d.Cards.Any(o => o.Id == p && o.BoardId == c.BoardId))
            && !CardRules.HasDependencyCycle(c.Id, graph)), "前置任務違反規則");
        var milestoneBoard = d.Milestones.ToDictionary(m => m.Id, m => m.BoardId);
        Add("卡片里程碑屬於同一看板（B12）", d.Cards.All(c => c.MilestoneId is not { } m || milestoneBoard.GetValueOrDefault(m) == c.BoardId), "有跨看板里程碑");
        Add("開始日期不晚於到期日（B4）", d.Cards.All(c => !(c.StartDate > c.DueDate)), "開始日期晚於到期日");
        AtLeast("里程碑", d.Milestones.Count);
        AtLeast("卡片：多人指派", d.Cards.Count(c => c.CollaboratorIds.Count > 0));
        AtLeast("卡片：有前置任務", d.Cards.Count(c => c.PredecessorIds.Count > 0));

        // 留言：作者為 Owner/Editor 且不在已封存卡片（B7、B8）
        var roleOf = d.BoardMembers.ToDictionary(m => (m.BoardId, m.UserId), m => m.Role);
        var cardById = d.Cards.ToDictionary(c => c.Id);
        Add("留言作者為 Owner/Editor（B8）", d.Comments.All(c =>
            roleOf.TryGetValue((cardById[c.CardId].BoardId, c.AuthorId), out var r) && r != BoardRole.Viewer), "有 Viewer 或非成員留言");
        Add("留言不在已封存卡片（B7）", d.Comments.All(c => !cardById[c.CardId].IsArchived), "有留言在已封存卡片");

        // 欄位 / 卡片 Order 連續（從 0 起算）
        var colOrderOk = d.BoardColumns.GroupBy(c => c.BoardId)
            .All(g => g.Select(c => c.Order).OrderBy(o => o).SequenceEqual(Enumerable.Range(0, g.Count())));
        Add("同看板欄位 Order 連續", colOrderOk, "欄位 Order 不連續");
        var cardOrderOk = d.Cards.GroupBy(c => c.ColumnId)
            .All(g => g.Select(c => c.Order).OrderBy(o => o).SequenceEqual(Enumerable.Range(0, g.Count())));
        Add("同欄卡片 Order 連續（含已封存）", cardOrderOk, "卡片 Order 不連續");

        // 完成欄（B3、B5）
        var doneCols = d.BoardColumns.Where(c => c.IsDoneColumn).ToList();
        Add("每個看板恰有一個完成欄", d.Boards.All(b => doneCols.Count(c => c.BoardId == b.Id) == 1), "完成欄數量不為 1");
        Add("完成欄 WipLimit 為 null（B3）", doneCols.All(c => c.WipLimit is null), "完成欄有 WipLimit");
        var doneIds = doneCols.Select(c => c.Id).ToHashSet();
        Add("完成欄卡片有 CompletedAt、其他沒有（B5）",
            d.Cards.All(c => doneIds.Contains(c.ColumnId) == (c.CompletedAt is not null)), "CompletedAt 與完成欄不一致");

        // WIP（B3）
        int Active(BoardColumn col) => d.Cards.Count(c => c.ColumnId == col.Id && !c.IsArchived);
        var limited = d.BoardColumns.Where(c => c.WipLimit is not null).ToList();
        Add("沒有欄位超過 WipLimit（B3）", limited.All(c => Active(c) <= c.WipLimit), "有欄位超過上限");
        AtLeast("WIP 已滿欄位（卡片數＝上限）", limited.Count(c => Active(c) == c.WipLimit));
        AtLeast("WIP 未滿欄位", limited.Count(c => Active(c) < c.WipLimit));
        AtLeast("不限 WIP 欄位", d.BoardColumns.Count(c => c.WipLimit is null));
        Add("有已封存卡片的欄位仍以未封存數計算 WIP", d.Cards.Any(c => c.IsArchived && limited.Any(l => l.Id == c.ColumnId && Active(l) == l.WipLimit)), "缺少此情境");

        // 使用者 / 看板 / 角色
        AtLeast("Admin", d.Users.Count(u => u.Role == GlobalRole.Admin));
        AtLeast("Member", d.Users.Count(u => u.Role == GlobalRole.Member));
        AtLeast("看板", d.Boards.Count);
        foreach (var role in Enum.GetValues<BoardRole>())
            AtLeast($"看板角色 {role}", d.BoardMembers.Count(m => m.Role == role));
        Add("每個看板都有 Owner", d.Boards.All(b => d.BoardMembers.Any(m => m.BoardId == b.Id && m.Role == BoardRole.Owner)), "有看板沒有 Owner");
        Add("使用者帳號唯一且有密碼雜湊", d.Users.Select(u => u.Username.ToLowerInvariant()).Distinct().Count() == d.Users.Count
            && d.Users.All(u => u.PasswordHash.StartsWith("v1.")), "帳號重複或缺密碼雜湊");

        // 卡片情況（日期相對今天；逾期依 B6）
        bool Overdue(Card c) => c.DueDate is { } due && due < today && !c.IsArchived && !doneIds.Contains(c.ColumnId);
        AtLeast("卡片：逾期", d.Cards.Count(Overdue));
        AtLeast("卡片：今日到期", d.Cards.Count(c => c.DueDate == today));
        AtLeast("卡片：未來到期", d.Cards.Count(c => c.DueDate > today));
        AtLeast("卡片：無到期日", d.Cards.Count(c => c.DueDate is null));
        AtLeast("卡片：已封存", d.Cards.Count(c => c.IsArchived));
        AtLeast("卡片：已完成", d.Cards.Count(c => c.CompletedAt is not null));
        AtLeast("卡片：已指派", d.Cards.Count(c => c.AssigneeId is not null));
        AtLeast("卡片：未指派", d.Cards.Count(c => c.AssigneeId is null));
        foreach (var p in Enum.GetValues<CardPriority>())
            AtLeast($"卡片優先級 {p}", d.Cards.Count(c => c.Priority == p));
        Add("日期合理（建立時間不在未來、CompletedAt 不在未來）",
            d.Cards.All(c => c.CreatedAt <= now && c.UpdatedAt <= now && (c.CompletedAt is null || c.CompletedAt <= now)), "有日期在未來");
        Add("卡片規則（B4）：Title 1~100、Description ≤2000、Version ≥1",
            d.Cards.All(c => c.Title.Trim().Length is >= 1 and <= 100 && c.Description.Length <= 2000 && c.Version >= 1), "卡片欄位違反規則");

        // 標籤 / 留言 / 活動紀錄
        AtLeast("標籤", d.Labels.Count);
        AtLeast("留言", d.Comments.Count);
        AtLeast("活動紀錄", d.ActivityLogs.Count);
        Add("標籤名稱 1~20 字且同看板不重複（B11）", d.Labels.All(l => l.Name.Length is >= 1 and <= 20)
            && d.Labels.GroupBy(l => l.BoardId).All(g => g.Select(l => l.Name.ToLowerInvariant()).Distinct().Count() == g.Count()), "標籤違反規則");
        Add("留言 1~500 字（B8）", d.Comments.All(c => c.Content.Length is >= 1 and <= 500), "留言長度不合規");
        foreach (var type in Enum.GetValues<ActivityType>())
            AtLeast($"活動紀錄類型 {type}", d.ActivityLogs.Count(a => a.Type == type));

        return new SeedVerifyReport(checks.All(c => c.Passed), checks);
    }
}
