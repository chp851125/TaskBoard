using TaskBoard.Server.Dtos;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IBoardService
{
    /// <summary>B1：我的看板；Admin 看全部。</summary>
    IReadOnlyList<BoardSummaryDto> GetMyBoards();
    BoardDetailDto GetBoard(int boardId);
    /// <summary>建立者為 Owner，並自動建立三個預設欄位（B3）。</summary>
    BoardDetailDto CreateBoard(BoardRequest request);
    BoardDetailDto UpdateBoard(int boardId, BoardRequest request);
    /// <summary>連同欄位、成員、標籤、卡片、留言、活動紀錄一併刪除。</summary>
    void DeleteBoard(int boardId);
}

public class BoardService(
    IRepository<Board> boards,
    IRepository<BoardMember> members,
    IRepository<BoardColumn> columns,
    IRepository<Label> labels,
    IRepository<Card> cards,
    IRepository<Comment> comments,
    IRepository<ActivityLog> logs,
    IRepository<User> users,
    ICurrentUser currentUser,
    IBoardAccess access) : IBoardService
{
    public const int NameMax = 50;
    public const int DescriptionMax = 500;

    public IReadOnlyList<BoardSummaryDto> GetMyBoards()
    {
        var allMembers = members.GetAll();
        var allCards = cards.GetAll();
        var columnMap = columns.GetAll().ToDictionary(c => c.Id);
        var names = users.GetAll().ToDictionary(u => u.Id, u => u.DisplayName);

        return access.Visible()
            .Select(x =>
            {
                var boardMembers = allMembers.Where(m => m.BoardId == x.Board.Id).OrderBy(m => m.Role).ThenBy(m => m.UserId).ToList();
                var active = allCards.Where(c => c.BoardId == x.Board.Id && !c.IsArchived).ToList();
                return new BoardSummaryDto(
                    x.Board.Id, x.Board.Name, x.Board.Description, x.Board.CreatedAt, x.Role,
                    boardMembers.Count, active.Count,
                    active.Count(c => columnMap[c.ColumnId].IsDoneColumn),
                    active.Count(c => CardRules.IsOverdue(c, columnMap[c.ColumnId])),
                    boardMembers.Where(m => names.ContainsKey(m.UserId)).Select(m => names[m.UserId]).ToList());
            })
            .ToList();
    }

    public BoardDetailDto GetBoard(int boardId)
    {
        var (board, role) = access.Require(boardId, BoardRole.Viewer);
        return BuildDetail(board, role);
    }

    public BoardDetailDto CreateBoard(BoardRequest request)
    {
        var userId = currentUser.Id;
        var name = InputRules.RequiredText(request.Name, "看板名稱", 1, NameMax);
        var description = InputRules.OptionalText(request.Description, "看板說明", DescriptionMax);

        var board = boards.Add(new Board { Name = name, Description = description, CreatedAt = DateTime.UtcNow });
        members.Add(new BoardMember { BoardId = board.Id, UserId = userId, Role = BoardRole.Owner });

        string[] defaults = ["待辦", "進行中", "完成"];
        for (var i = 0; i < defaults.Length; i++)
            columns.Add(new BoardColumn
            {
                BoardId = board.Id,
                Name = defaults[i],
                Order = i,
                WipLimit = null,
                IsDoneColumn = i == defaults.Length - 1
            });

        return BuildDetail(board, BoardRole.Owner);
    }

    public BoardDetailDto UpdateBoard(int boardId, BoardRequest request)
    {
        var (board, role) = access.Require(boardId, BoardRole.Owner);
        board.Name = InputRules.RequiredText(request.Name, "看板名稱", 1, NameMax);
        board.Description = InputRules.OptionalText(request.Description, "看板說明", DescriptionMax);
        boards.Update(board);
        return BuildDetail(board, role);
    }

    public void DeleteBoard(int boardId)
    {
        access.Require(boardId, BoardRole.Owner);

        // 避免刪除途中有卡片寫入，留下孤兒資料。
        lock (CardWriteGate.Sync) DeleteBoardData(boardId);
    }

    private void DeleteBoardData(int boardId)
    {
        var boardCards = cards.Find(c => c.BoardId == boardId);
        var cardIds = boardCards.Select(c => c.Id).ToHashSet();
        foreach (var comment in comments.Find(c => cardIds.Contains(c.CardId))) comments.Delete(comment.Id);
        foreach (var card in boardCards) cards.Delete(card.Id);
        foreach (var log in logs.Find(l => l.BoardId == boardId)) logs.Delete(log.Id);
        foreach (var label in labels.Find(l => l.BoardId == boardId)) labels.Delete(label.Id);
        foreach (var column in columns.Find(c => c.BoardId == boardId)) columns.Delete(column.Id);
        foreach (var member in members.Find(m => m.BoardId == boardId)) members.Delete(member.Id);
        boards.Delete(boardId);
    }

    private BoardDetailDto BuildDetail(Board board, BoardRole role)
    {
        var userMap = users.GetAll().ToDictionary(u => u.Id);
        var memberDtos = members.Find(m => m.BoardId == board.Id)
            .Where(m => userMap.ContainsKey(m.UserId))
            .OrderBy(m => m.Role).ThenBy(m => userMap[m.UserId].DisplayName, StringComparer.Ordinal)
            .Select(m => BoardMemberDto.From(m, userMap[m.UserId]))
            .ToList();

        return new BoardDetailDto(
            board.Id, board.Name, board.Description, board.CreatedAt, role,
            columns.Find(c => c.BoardId == board.Id).OrderBy(c => c.Order).Select(ColumnDto.From).ToList(),
            memberDtos,
            labels.Find(l => l.BoardId == board.Id).OrderBy(l => l.Id).Select(LabelDto.From).ToList());
    }
}
