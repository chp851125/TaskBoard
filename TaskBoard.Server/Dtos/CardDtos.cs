using System.ComponentModel.DataAnnotations;
using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dtos;

// ---- 回應 ----

/// <summary>IsOverdue 於回傳時計算，不存檔（B6）。</summary>
public record CardDto(
    int Id, int BoardId, int ColumnId, int Order, string Title, string Description, CardPriority Priority,
    DateOnly? DueDate, int? AssigneeId, IReadOnlyList<int> LabelIds, bool IsArchived, DateTime? CompletedAt,
    DateTime CreatedAt, DateTime UpdatedAt, int Version, bool IsOverdue)
{
    public static CardDto From(Card c, bool isOverdue) => new(
        c.Id, c.BoardId, c.ColumnId, c.Order, c.Title, c.Description, c.Priority,
        c.DueDate, c.AssigneeId, c.LabelIds.ToList(), c.IsArchived, c.CompletedAt,
        c.CreatedAt, c.UpdatedAt, c.Version, isOverdue);
}

// ---- 請求 ----

public class CreateCardRequest
{
    [Required(ErrorMessage = "請指定欄位。")]
    public int? ColumnId { get; set; }

    [Required(ErrorMessage = "請輸入卡片標題。")]
    public string Title { get; set; } = "";

    public string? Description { get; set; }

    /// <summary>省略時為 Medium。</summary>
    public CardPriority? Priority { get; set; }

    public DateOnly? DueDate { get; set; }
    public int? AssigneeId { get; set; }
    public List<int>? LabelIds { get; set; }
}

/// <summary>整筆取代：DueDate / AssigneeId 為 null 代表清除，LabelIds 省略代表沒有標籤。</summary>
public class UpdateCardRequest
{
    [Required(ErrorMessage = "請提供卡片版本。")]
    public int? Version { get; set; }

    [Required(ErrorMessage = "請輸入卡片標題。")]
    public string Title { get; set; } = "";

    public string? Description { get; set; }

    [Required(ErrorMessage = "請指定優先級。")]
    public CardPriority? Priority { get; set; }

    public DateOnly? DueDate { get; set; }
    public int? AssigneeId { get; set; }
    public List<int>? LabelIds { get; set; }
}

public class MoveCardRequest
{
    [Required(ErrorMessage = "請提供卡片版本。")]
    public int? Version { get; set; }

    [Required(ErrorMessage = "請指定目標欄位。")]
    public int? TargetColumnId { get; set; }

    /// <summary>在目標欄「未封存卡片」中的 0 起算位置。</summary>
    [Required(ErrorMessage = "請指定目標位置。")]
    public int? TargetIndex { get; set; }
}
