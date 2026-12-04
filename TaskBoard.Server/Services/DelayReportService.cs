using TaskBoard.Server.Dtos;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IDelayReportService
{
    /// <summary>落後分析（B13）。boardId 為 null 代表所有可見看板（B1）。不含已封存卡片。</summary>
    DelayReportDto GetReport(int? boardId);
}

public class DelayReportService(
    IRepository<Card> cards,
    IRepository<BoardColumn> columns,
    IRepository<Milestone> milestones,
    IRepository<User> users,
    IBoardAccess access) : IDelayReportService
{
    private sealed record Node(Card Card, BoardColumn Column, int LateDays)
    {
        public bool IsDone => Column.IsDoneColumn;
    }

    public DelayReportDto GetReport(int? boardId)
    {
        IReadOnlyList<BoardAccessResult> visible =
            boardId is { } id ? [access.Require(id, BoardRole.Viewer)] : access.Visible();
        var boardNames = visible.ToDictionary(x => x.Board.Id, x => x.Board.Name);
        var columnMap = columns.GetAll().ToDictionary(c => c.Id);
        var userNames = users.GetAll().ToDictionary(u => u.Id, u => u.DisplayName);
        var today = CardRules.Today;

        var nodes = cards.Find(c => boardNames.ContainsKey(c.BoardId) && !c.IsArchived)
            .Select(c =>
            {
                var column = columnMap[c.ColumnId];
                var late = CardRules.IsOverdue(c, column) ? today.DayNumber - c.DueDate!.Value.DayNumber : 0;
                return new Node(c, column, late);
            })
            .ToDictionary(n => n.Card.Id);
        var open = nodes.Values.Where(n => !n.IsDone).ToList();

        // 只沿著「未完成」的前置任務往上追；已完成或已封存的不會再擋住後續工作。
        var upstream = open.ToDictionary(n => n.Card.Id, n => Upstream(n, nodes));
        var affected = open.ToDictionary(n => n.Card.Id, _ => 0);
        foreach (var ancestors in upstream.Values)
            foreach (var ancestor in ancestors) affected[ancestor.Card.Id]++;

        string? NameOf(int? userId) => userId is { } u ? userNames.GetValueOrDefault(u) : null;

        var items = new List<DelayItemDto>();
        foreach (var node in open)
        {
            var card = node.Card;
            var lateAncestors = upstream[card.Id].Where(a => a.LateDays > 0).ToList();
            var conflicts = Predecessors(node, nodes).Where(p => card.StartDate < p.Card.DueDate).ToList();
            DelayKind? found =
                node.LateDays > 0 ? (lateAncestors.Count > 0 ? DelayKind.CascadeDelay : DelayKind.RootDelay)
                : lateAncestors.Count > 0 ? DelayKind.AtRisk
                : conflicts.Count > 0 ? DelayKind.ScheduleConflict
                : null;
            if (found is not { } kind) continue;

            var causes = (kind == DelayKind.ScheduleConflict ? conflicts : lateAncestors)
                .OrderByDescending(a => a.LateDays).ThenBy(a => a.Card.Id)
                .Select(a => new CardRefDto(a.Card.Id, a.Card.BoardId, a.Card.Title, NameOf(a.Card.AssigneeId), a.LateDays))
                .ToList();
            items.Add(new DelayItemDto(card.Id, card.BoardId, boardNames[card.BoardId], node.Column.Name, card.Title,
                card.Priority, card.StartDate, card.DueDate, card.AssigneeId, NameOf(card.AssigneeId), kind, node.LateDays,
                causes, affected[card.Id]));
        }

        static bool LateDone(Node n) => n.IsDone && n.Card.CompletedAt is { } done && n.Card.DueDate is { } due
            && DateOnly.FromDateTime(done) > due;

        var people = nodes.Values
            .GroupBy(n => n.Card.AssigneeId)
            .Select(g =>
            {
                var mine = items.Where(i => i.AssigneeId == g.Key).ToList();
                return new PersonLoadDto(g.Key, NameOf(g.Key),
                    g.Count(n => !n.IsDone), g.Count(n => n.LateDays > 0),
                    mine.Count(i => i.Kind == DelayKind.RootDelay), mine.Count(i => i.Kind == DelayKind.CascadeDelay),
                    mine.Count(i => i.Kind == DelayKind.AtRisk), g.Sum(n => n.LateDays), g.Count(LateDone));
            })
            .Where(p => p.OpenCount > 0 || p.LateDoneCount > 0)
            .OrderByDescending(p => p.OverdueCount).ThenByDescending(p => p.TotalLateDays)
            .ThenByDescending(p => p.OpenCount).ThenBy(p => p.AssigneeId ?? int.MaxValue)
            .ToList();

        var troubled = items.Where(i => i.Kind != DelayKind.ScheduleConflict).Select(i => i.Id).ToHashSet();
        var progress = milestones.Find(m => boardNames.ContainsKey(m.BoardId))
            .OrderBy(m => m.DueDate).ThenBy(m => m.Id)
            .Select(m =>
            {
                var linked = nodes.Values.Where(n => n.Card.MilestoneId == m.Id).ToList();
                var done = linked.Count(n => n.IsDone);
                // 有問題的卡片：逾期、受前置任務延遲影響，或到期日排在里程碑之後。
                var problems = linked.Count(n => !n.IsDone && (troubled.Contains(n.Card.Id) || n.Card.DueDate > m.DueDate));
                var status = linked.Count == 0 ? MilestoneStatus.Empty
                    : done == linked.Count ? MilestoneStatus.Achieved
                    : m.DueDate < today ? MilestoneStatus.Missed
                    : problems > 0 ? MilestoneStatus.AtRisk
                    : MilestoneStatus.OnTrack;
                return new MilestoneProgressDto(m.Id, m.BoardId, boardNames[m.BoardId], m.Name, m.DueDate,
                    linked.Count, done, problems, status);
            })
            .ToList();

        return new DelayReportDto(
            open.Count,
            open.Count(n => n.LateDays > 0),
            items.Count(i => i.Kind == DelayKind.RootDelay),
            items.Count(i => i.Kind == DelayKind.CascadeDelay),
            items.Count(i => i.Kind == DelayKind.AtRisk),
            nodes.Values.Count(LateDone),
            items.OrderBy(i => i.Kind).ThenByDescending(i => i.LateDays).ThenByDescending(i => i.AffectedCount)
                .ThenBy(i => i.Id).ToList(),
            people,
            progress);
    }

    /// <summary>直接的未完成前置任務。</summary>
    private static IEnumerable<Node> Predecessors(Node node, Dictionary<int, Node> nodes)
    {
        foreach (var id in node.Card.PredecessorIds)
            if (nodes.TryGetValue(id, out var predecessor) && !predecessor.IsDone)
                yield return predecessor;
    }

    /// <summary>直接與間接的未完成前置任務。</summary>
    private static List<Node> Upstream(Node node, Dictionary<int, Node> nodes)
    {
        var found = new Dictionary<int, Node>();
        var pending = new Stack<Node>(Predecessors(node, nodes));
        while (pending.TryPop(out var current))
        {
            if (current.Card.Id == node.Card.Id || !found.TryAdd(current.Card.Id, current)) continue;
            foreach (var next in Predecessors(current, nodes)) pending.Push(next);
        }
        return found.Values.ToList();
    }
}
