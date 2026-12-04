using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dtos;

// ---- 回應 ----

/// <summary>跨看板清單（總覽、行事曆）用的卡片摘要。</summary>
public record OverviewCardDto(
    int Id, int BoardId, string BoardName, string ColumnName, string Title, CardPriority Priority,
    DateOnly? DueDate, int? AssigneeId, string? AssigneeName, IReadOnlyList<int> CollaboratorIds,
    IReadOnlyList<string> CollaboratorNames, bool IsDone, bool IsOverdue);

public record BoardProgressDto(int BoardId, string Name, BoardRole MyRole, int TotalCount, int DoneCount, int OverdueCount);

public record PriorityCountDto(CardPriority Priority, int Count);

public record DashboardActivityDto(string BoardName, ActivityLogDto Activity);

/// <summary>
/// 目前使用者可見看板的彙總，不含已封存卡片。「未完成」指不在完成欄；
/// DueSoon 為今天起 7 天內到期，CompletedRecent 為最近 7 天內完成。
/// </summary>
public record DashboardDto(
    int OpenCount, int OverdueCount, int DueSoonCount, int CompletedRecentCount,
    IReadOnlyList<BoardProgressDto> Boards,
    IReadOnlyList<PriorityCountDto> OpenByPriority,
    IReadOnlyList<OverviewCardDto> MyCards,
    IReadOnlyList<OverviewCardDto> AttentionCards,
    IReadOnlyList<DashboardActivityDto> RecentActivities);
