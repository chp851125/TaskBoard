using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dtos;

// ---- 回應 ----

/// <summary>
/// RootDelay：已逾期且沒有逾期的前置任務（延遲源頭）；CascadeDelay：已逾期且前置任務也逾期；
/// AtRisk：尚未逾期但前置任務逾期；ScheduleConflict：開始日期早於未完成前置任務的到期日。
/// </summary>
public enum DelayKind { RootDelay, CascadeDelay, AtRisk, ScheduleConflict }

public enum MilestoneStatus { Empty, OnTrack, AtRisk, Missed, Achieved }

public record CardRefDto(int Id, int BoardId, string Title, string? AssigneeName, int LateDays);

/// <summary>Causes 為造成問題的前置任務（含間接）；AffectedCount 為排在此卡片之後、尚未完成的任務數。</summary>
public record DelayItemDto(
    int Id, int BoardId, string BoardName, string ColumnName, string Title, CardPriority Priority,
    DateOnly? StartDate, DateOnly? DueDate, int? AssigneeId, string? AssigneeName, DelayKind Kind, int LateDays,
    IReadOnlyList<CardRefDto> Causes, int AffectedCount);

/// <summary>以主要負責人彙總；AssigneeId 為 null 代表未指派。LateDoneCount 為逾期後才完成的卡片數。</summary>
public record PersonLoadDto(
    int? AssigneeId, string? AssigneeName, int OpenCount, int OverdueCount, int RootDelayCount, int CascadeDelayCount,
    int AtRiskCount, int TotalLateDays, int LateDoneCount);

public record MilestoneProgressDto(
    int Id, int BoardId, string BoardName, string Name, DateOnly DueDate, int TotalCount, int DoneCount,
    int ProblemCount, MilestoneStatus Status);

public record DelayReportDto(
    int OpenCount, int OverdueCount, int RootDelayCount, int CascadeDelayCount, int AtRiskCount, int LateDoneCount,
    IReadOnlyList<DelayItemDto> Items, IReadOnlyList<PersonLoadDto> People,
    IReadOnlyList<MilestoneProgressDto> Milestones);
