using System.ComponentModel.DataAnnotations;
using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dtos;

// ---- 回應 ----

/// <summary>MyRole 為目前使用者在該看板的有效角色（Admin 一律視為 Owner）。卡片數只算未封存者。</summary>
public record BoardSummaryDto(
    int Id, string Name, string Description, DateTime CreatedAt, BoardRole MyRole, int MemberCount, int CardCount,
    int DoneCount, int OverdueCount, IReadOnlyList<string> MemberNames);

public record ColumnDto(int Id, int BoardId, string Name, int Order, int? WipLimit, bool IsDoneColumn)
{
    public static ColumnDto From(BoardColumn c) => new(c.Id, c.BoardId, c.Name, c.Order, c.WipLimit, c.IsDoneColumn);
}

public record BoardMemberDto(int UserId, string Username, string DisplayName, BoardRole Role)
{
    public static BoardMemberDto From(BoardMember m, User u) => new(u.Id, u.Username, u.DisplayName, m.Role);
}

/// <summary>可加入看板的使用者（尚非成員）。</summary>
public record MemberCandidateDto(int UserId, string Username, string DisplayName)
{
    public static MemberCandidateDto From(User u) => new(u.Id, u.Username, u.DisplayName);
}

public record LabelDto(int Id, int BoardId, string Name, string Color)
{
    public static LabelDto From(Label l) => new(l.Id, l.BoardId, l.Name, l.Color);
}

public record MilestoneDto(int Id, int BoardId, string Name, DateOnly DueDate)
{
    public static MilestoneDto From(Milestone m) => new(m.Id, m.BoardId, m.Name, m.DueDate);
}

public record BoardDetailDto(
    int Id, string Name, string Description, DateTime CreatedAt, BoardRole MyRole,
    IReadOnlyList<ColumnDto> Columns, IReadOnlyList<BoardMemberDto> Members, IReadOnlyList<LabelDto> Labels,
    IReadOnlyList<MilestoneDto> Milestones);

// ---- 請求 ----

public class BoardRequest
{
    [Required(ErrorMessage = "請輸入看板名稱。")]
    public string Name { get; set; } = "";

    public string? Description { get; set; }
}

/// <summary>建立看板時可一併設定成員、欄位、標籤與里程碑；Columns 省略代表使用三個預設欄位（B3）。</summary>
public class CreateBoardRequest : BoardRequest
{
    /// <summary>建立者以外的成員；建立者一律為 Owner。</summary>
    public List<AddMemberRequest>? Members { get; set; }

    public List<NewColumnRequest>? Columns { get; set; }
    public List<LabelRequest>? Labels { get; set; }
    public List<MilestoneRequest>? Milestones { get; set; }
}

public class NewColumnRequest
{
    [Required(ErrorMessage = "請輸入欄位名稱。")]
    public string Name { get; set; } = "";

    public int? WipLimit { get; set; }
    public bool IsDoneColumn { get; set; }
}

public class MilestoneRequest
{
    [Required(ErrorMessage = "請輸入里程碑名稱。")]
    public string Name { get; set; } = "";

    [Required(ErrorMessage = "請指定里程碑日期。")]
    public DateOnly? DueDate { get; set; }
}

public class AddMemberRequest
{
    [Required(ErrorMessage = "請指定使用者。")]
    public int? UserId { get; set; }

    [Required(ErrorMessage = "請指定看板角色。")]
    public BoardRole? Role { get; set; }
}

public class UpdateMemberRoleRequest
{
    [Required(ErrorMessage = "請指定看板角色。")]
    public BoardRole? Role { get; set; }
}

public class ColumnNameRequest
{
    [Required(ErrorMessage = "請輸入欄位名稱。")]
    public string Name { get; set; } = "";
}

public class MoveColumnRequest
{
    [Required(ErrorMessage = "請指定目標順序。")]
    public int? Order { get; set; }
}

/// <summary>WipLimit 為 null 表示不限。</summary>
public class SetWipLimitRequest
{
    public int? WipLimit { get; set; }
}

public class LabelRequest
{
    [Required(ErrorMessage = "請輸入標籤名稱。")]
    public string Name { get; set; } = "";

    [Required(ErrorMessage = "請指定標籤顏色。")]
    public string Color { get; set; } = "";
}
