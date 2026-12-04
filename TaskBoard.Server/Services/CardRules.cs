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
}
