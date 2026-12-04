using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dtos;

// ---- 回應 ----

public record ActivityLogDto(
    int Id, int BoardId, int? CardId, int ActorId, string ActorName, ActivityType Type,
    string Description, DateTime CreatedAt)
{
    public static ActivityLogDto From(ActivityLog a, string actorName) =>
        new(a.Id, a.BoardId, a.CardId, a.ActorId, actorName, a.Type, a.Description, a.CreatedAt);
}
