using TaskBoard.Server.Models;

namespace TaskBoard.Server.Services;

/// <summary>多個 Service 共用的卡片規則。</summary>
public static class CardRules
{
    /// <summary>今天的日期（UTC）。</summary>
    public static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow);

    /// <summary>B6：到期日早於今天（UTC），且不在完成欄、未封存。</summary>
    public static bool IsOverdue(Card card, BoardColumn column) =>
        !card.IsArchived && !column.IsDoneColumn && card.DueDate is { } due && due < Today;

    /// <summary>主要負責人或協作者。</summary>
    public static bool IsAssignedTo(Card card, int userId) =>
        card.AssigneeId == userId || card.CollaboratorIds.Contains(userId);

    /// <summary>從 <paramref name="cardId"/> 沿前置任務往上走，是否會走回自己。</summary>
    public static bool HasDependencyCycle(int cardId, IReadOnlyDictionary<int, List<int>> predecessors)
    {
        var seen = new HashSet<int>();
        var pending = new Stack<int>(predecessors.GetValueOrDefault(cardId) ?? []);
        while (pending.TryPop(out var id))
        {
            if (id == cardId) return true;
            if (!seen.Add(id)) continue;
            foreach (var next in predecessors.GetValueOrDefault(id) ?? []) pending.Push(next);
        }
        return false;
    }
}
