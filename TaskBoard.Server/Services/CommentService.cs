using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface ICommentService
{
    /// <summary>卡片留言，舊到新。</summary>
    IReadOnlyList<CommentDto> GetComments(int boardId, int cardId);
    /// <summary>Owner / Editor 可留言；已封存卡片不可（B7、B8），並寫入活動紀錄（B9）。</summary>
    CommentDto Add(int boardId, int cardId, CreateCommentRequest request);
    /// <summary>限留言者本人或 Owner / Admin（B8）；Viewer 與已封存卡片一律不可刪。</summary>
    void Delete(int boardId, int cardId, int commentId);
}

public class CommentService(
    IRepository<Comment> comments,
    IRepository<Card> cards,
    IRepository<User> users,
    ICurrentUser currentUser,
    IBoardAccess access,
    IActivityService activities) : ICommentService
{
    public const int ContentMax = 500;

    public IReadOnlyList<CommentDto> GetComments(int boardId, int cardId)
    {
        access.Require(boardId, BoardRole.Viewer);
        FindCard(boardId, cardId);
        var names = users.GetAll().ToDictionary(u => u.Id, u => u.DisplayName);
        return comments.Find(c => c.CardId == cardId)
            .OrderBy(c => c.CreatedAt).ThenBy(c => c.Id)
            .Select(c => CommentDto.From(c, names.GetValueOrDefault(c.AuthorId) ?? $"使用者 {c.AuthorId}"))
            .ToList();
    }

    public CommentDto Add(int boardId, int cardId, CreateCommentRequest request)
    {
        access.Require(boardId, BoardRole.Editor);
        var content = InputRules.RequiredText(request.Content, "留言內容", 1, ContentMax);

        // 與封存、刪除看板互斥，避免寫入已封存或已刪除的卡片。
        lock (CardWriteGate.Sync)
        {
            var card = FindCard(boardId, cardId);
            if (card.IsArchived) throw new BusinessRuleException("已封存的卡片不可留言，請先還原。");

            var authorId = currentUser.Id;
            var comment = comments.Add(new Comment
            {
                CardId = card.Id,
                AuthorId = authorId,
                Content = content,
                CreatedAt = DateTime.UtcNow
            });
            activities.Record(card, ActivityType.CommentAdded, $"在卡片『{card.Title}』新增了留言");
            return CommentDto.From(comment, users.GetById(authorId)?.DisplayName ?? $"使用者 {authorId}");
        }
    }

    public void Delete(int boardId, int cardId, int commentId)
    {
        // Viewer 唯讀（B2），即使是自己先前的留言也不可刪。
        var (_, role) = access.Require(boardId, BoardRole.Editor);

        lock (CardWriteGate.Sync)
        {
            var card = FindCard(boardId, cardId);
            var comment = comments.GetById(commentId);
            if (comment is null || comment.CardId != card.Id) throw new NotFoundException("找不到指定的留言。");
            if (comment.AuthorId != currentUser.Id && role != BoardRole.Owner) // Admin 視為 Owner
                throw new ForbiddenException("只有留言者本人、看板擁有者或系統管理員可以刪除留言。");
            if (card.IsArchived) throw new BusinessRuleException("已封存卡片的留言不可刪除，請先還原。");

            comments.Delete(comment.Id);
        }
    }

    private Card FindCard(int boardId, int cardId)
    {
        var card = cards.GetById(cardId);
        if (card is null || card.BoardId != boardId) throw new NotFoundException("找不到指定的卡片。");
        return card;
    }
}
