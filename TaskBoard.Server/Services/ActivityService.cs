using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IActivityService
{
    /// <summary>以目前使用者為操作者寫入一筆卡片活動紀錄（B9）。權限由呼叫端先行判斷。</summary>
    void Record(Card card, ActivityType type, string action);
    /// <summary>看板活動紀錄，新到舊分頁。</summary>
    PagedResult<ActivityLogDto> GetByBoard(int boardId, int page);
    /// <summary>單張卡片的全部活動紀錄，新到舊。</summary>
    IReadOnlyList<ActivityLogDto> GetByCard(int boardId, int cardId);
}

public class ActivityService(
    IRepository<ActivityLog> logs,
    IRepository<Card> cards,
    IRepository<User> users,
    ICurrentUser currentUser,
    IBoardAccess access) : IActivityService
{
    public const int PageSize = 20;

    public void Record(Card card, ActivityType type, string action)
    {
        var actorId = currentUser.Id;
        var actorName = users.GetById(actorId)?.DisplayName ?? $"使用者 {actorId}";
        logs.Add(new ActivityLog
        {
            BoardId = card.BoardId,
            CardId = card.Id,
            ActorId = actorId,
            Type = type,
            Description = $"{actorName} {action}", // 描述一律以操作者顯示名稱開頭
            CreatedAt = DateTime.UtcNow
        });
    }

    public PagedResult<ActivityLogDto> GetByBoard(int boardId, int page)
    {
        access.Require(boardId, BoardRole.Viewer);
        if (page < 1) throw new BusinessRuleException("頁碼須從 1 開始。");

        var all = logs.Find(l => l.BoardId == boardId);
        var totalPages = (all.Count + PageSize - 1) / PageSize;
        // 先比對頁數再計算 Skip，避免極大的頁碼造成整數溢位。
        var items = page > totalPages ? [] : ToDtos(NewestFirst(all).Skip((page - 1) * PageSize).Take(PageSize));
        return new PagedResult<ActivityLogDto>(items, page, PageSize, all.Count, totalPages);
    }

    public IReadOnlyList<ActivityLogDto> GetByCard(int boardId, int cardId)
    {
        access.Require(boardId, BoardRole.Viewer);
        if (cards.GetById(cardId)?.BoardId != boardId) throw new NotFoundException("找不到指定的卡片。");
        return ToDtos(NewestFirst(logs.Find(l => l.BoardId == boardId && l.CardId == cardId)));
    }

    private static IEnumerable<ActivityLog> NewestFirst(IEnumerable<ActivityLog> source) =>
        source.OrderByDescending(l => l.CreatedAt).ThenByDescending(l => l.Id);

    private List<ActivityLogDto> ToDtos(IEnumerable<ActivityLog> source)
    {
        var names = users.GetAll().ToDictionary(u => u.Id, u => u.DisplayName);
        return source
            .Select(l => ActivityLogDto.From(l, names.GetValueOrDefault(l.ActorId) ?? $"使用者 {l.ActorId}"))
            .ToList();
    }
}
