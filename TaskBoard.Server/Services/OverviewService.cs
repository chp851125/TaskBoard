using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IOverviewService
{
    /// <summary>目前使用者可見看板的總覽（B1）。</summary>
    DashboardDto GetDashboard();
    /// <summary>可見看板中，到期日落在區間內（含兩端）的未封存卡片，依到期日排列。</summary>
    IReadOnlyList<OverviewCardDto> GetCalendar(DateOnly from, DateOnly to);
}

public class OverviewService(
    IRepository<Card> cards,
    IRepository<BoardColumn> columns,
    IRepository<ActivityLog> logs,
    IRepository<User> users,
    ICurrentUser currentUser,
    IBoardAccess access) : IOverviewService
{
    public const int SoonDays = 7;
    public const int RecentDays = 7;
    public const int ListSize = 8;
    public const int CalendarMaxDays = 62;

    public DashboardDto GetDashboard()
    {
        var userId = currentUser.Id;
        var visible = access.Visible();
        var all = VisibleCards(visible);
        var open = all.Where(c => !c.IsDone).ToList();
        var today = CardRules.Today;
        var soonEnd = today.AddDays(SoonDays - 1);
        var recentStart = DateTime.UtcNow.AddDays(-RecentDays);
        var boardIds = visible.Select(x => x.Board.Id).ToHashSet();
        var completedRecent = cards.Find(c => boardIds.Contains(c.BoardId) && !c.IsArchived && c.CompletedAt >= recentStart).Count;

        return new DashboardDto(
            open.Count,
            open.Count(c => c.IsOverdue),
            open.Count(c => c.DueDate >= today && c.DueDate <= soonEnd),
            completedRecent,
            visible.Select(x =>
            {
                var inBoard = all.Where(c => c.BoardId == x.Board.Id).ToList();
                return new BoardProgressDto(x.Board.Id, x.Board.Name, x.Role,
                    inBoard.Count, inBoard.Count(c => c.IsDone), inBoard.Count(c => c.IsOverdue));
            }).ToList(),
            Enum.GetValues<CardPriority>().Select(p => new PriorityCountDto(p, open.Count(c => c.Priority == p))).ToList(),
            ByUrgency(open.Where(c => c.AssigneeId == userId || c.CollaboratorIds.Contains(userId))).ToList(),
            ByUrgency(open.Where(c => c.DueDate <= soonEnd)).Take(ListSize).ToList(),
            RecentActivities(visible));
    }

    public IReadOnlyList<OverviewCardDto> GetCalendar(DateOnly from, DateOnly to)
    {
        if (to < from) throw new BusinessRuleException("結束日期不可早於開始日期。");
        if (to.DayNumber - from.DayNumber >= CalendarMaxDays)
            throw new BusinessRuleException($"查詢區間最多 {CalendarMaxDays} 天。");

        return ByUrgency(VisibleCards(access.Visible()).Where(c => c.DueDate >= from && c.DueDate <= to)).ToList();
    }

    // ---- 內部 ----

    /// <summary>到期日早者在前（無到期日排最後），同日以優先級高者在前。</summary>
    private static IEnumerable<OverviewCardDto> ByUrgency(IEnumerable<OverviewCardDto> source) =>
        source.OrderBy(c => c.DueDate ?? DateOnly.MaxValue).ThenByDescending(c => c.Priority).ThenBy(c => c.Id);

    private List<OverviewCardDto> VisibleCards(IReadOnlyList<BoardAccessResult> visible)
    {
        var boardNames = visible.ToDictionary(x => x.Board.Id, x => x.Board.Name);
        var columnMap = columns.GetAll().ToDictionary(c => c.Id);
        var userNames = UserNames();
        return cards.Find(c => boardNames.ContainsKey(c.BoardId) && !c.IsArchived)
            .Select(c =>
            {
                var column = columnMap[c.ColumnId];
                return new OverviewCardDto(c.Id, c.BoardId, boardNames[c.BoardId], column.Name, c.Title, c.Priority,
                    c.DueDate, c.AssigneeId,
                    c.AssigneeId is { } assignee ? userNames.GetValueOrDefault(assignee) : null,
                    c.CollaboratorIds.ToList(),
                    c.CollaboratorIds.Where(userNames.ContainsKey).Select(id => userNames[id]).ToList(),
                    column.IsDoneColumn, CardRules.IsOverdue(c, column));
            })
            .ToList();
    }

    private List<DashboardActivityDto> RecentActivities(IReadOnlyList<BoardAccessResult> visible)
    {
        var boardNames = visible.ToDictionary(x => x.Board.Id, x => x.Board.Name);
        var userNames = UserNames();
        return logs.Find(l => boardNames.ContainsKey(l.BoardId))
            .OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id)
            .Take(ListSize)
            .Select(l => new DashboardActivityDto(boardNames[l.BoardId],
                ActivityLogDto.From(l, userNames.GetValueOrDefault(l.ActorId) ?? $"使用者 {l.ActorId}")))
            .ToList();
    }

    private Dictionary<int, string> UserNames() => users.GetAll().ToDictionary(u => u.Id, u => u.DisplayName);
}
