using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IBoardService
{
    /// <summary>B1：我的看板；Admin 看全部。</summary>
    IReadOnlyList<BoardSummaryDto> GetMyBoards();
    BoardDetailDto GetBoard(int boardId);
    /// <summary>建立新看板時可邀請的使用者（自己以外）。</summary>
    IReadOnlyList<MemberCandidateDto> GetNewBoardCandidates();
    /// <summary>建立者為 Owner；可一併設定成員、欄位、標籤、里程碑，全部驗證通過才寫入（B3）。</summary>
    BoardDetailDto CreateBoard(CreateBoardRequest request);
    BoardDetailDto UpdateBoard(int boardId, BoardRequest request);
    /// <summary>連同欄位、成員、標籤、卡片、留言、活動紀錄一併刪除。</summary>
    void DeleteBoard(int boardId);
}

public class BoardService(
    IRepository<Board> boards,
    IRepository<BoardMember> members,
    IRepository<BoardColumn> columns,
    IRepository<Label> labels,
    IRepository<Milestone> milestones,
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

    public IReadOnlyList<MemberCandidateDto> GetNewBoardCandidates()
    {
        var userId = currentUser.Id;
        return users.Find(u => u.Id != userId)
            .OrderBy(u => u.DisplayName, StringComparer.Ordinal)
            .Select(MemberCandidateDto.From)
            .ToList();
    }

    public BoardDetailDto CreateBoard(CreateBoardRequest request)
    {
        var userId = currentUser.Id;
        var name = InputRules.RequiredText(request.Name, "看板名稱", 1, NameMax);
        var description = InputRules.OptionalText(request.Description, "看板說明", DescriptionMax);

        // 全部先驗證完再寫入，避免留下只建一半的看板。
        var newMembers = ValidNewMembers(userId, request.Members ?? []);
        var newColumns = ValidNewColumns(request.Columns);
        var newLabels = ValidNewLabels(request.Labels ?? []);
        var newMilestones = ValidNewMilestones(request.Milestones ?? []);

        var board = boards.Add(new Board { Name = name, Description = description, CreatedAt = DateTime.UtcNow });
        members.Add(new BoardMember { BoardId = board.Id, UserId = userId, Role = BoardRole.Owner });
        foreach (var member in newMembers)
        {
            member.BoardId = board.Id;
            members.Add(member);
        }
        foreach (var column in newColumns)
        {
            column.BoardId = board.Id;
            columns.Add(column);
        }
        foreach (var label in newLabels)
        {
            label.BoardId = board.Id;
            labels.Add(label);
        }
        foreach (var milestone in newMilestones)
        {
            milestone.BoardId = board.Id;
            milestones.Add(milestone);
        }

        return BuildDetail(board, BoardRole.Owner);
    }

    private List<BoardMember> ValidNewMembers(int creatorId, List<AddMemberRequest> requests)
    {
        EnsureNoNullItem(requests, "成員");
        var ids = requests.Select(r => r.UserId!.Value).ToList();
        if (ids.Contains(creatorId))
            throw new BusinessRuleException("建立者會自動成為擁有者，不需要另外加入。");
        if (ids.Distinct().Count() != ids.Count)
            throw new BusinessRuleException("同一位使用者只能加入一次。");
        if (ids.Any(id => users.GetById(id) is null))
            throw new BusinessRuleException("指定的使用者不存在。");
        if (requests.Any(r => !Enum.IsDefined(r.Role!.Value)))
            throw new BusinessRuleException("看板角色不正確。");
        return requests.Select(r => new BoardMember { UserId = r.UserId!.Value, Role = r.Role!.Value }).ToList();
    }

    private static List<BoardColumn> ValidNewColumns(List<NewColumnRequest>? requests)
    {
        requests ??=
        [
            new() { Name = "待辦" },
            new() { Name = "進行中" },
            new() { Name = "完成", IsDoneColumn = true }
        ];
        EnsureNoNullItem(requests, "欄位");
        if (requests.Count(r => r.IsDoneColumn) != 1)
            throw new BusinessRuleException("每個看板必須剛好有一個完成欄。");
        return requests.Select((r, order) =>
        {
            ColumnService.EnsureWipLimit(r.WipLimit, r.IsDoneColumn);
            return new BoardColumn
            {
                Name = InputRules.RequiredText(r.Name, "欄位名稱", 1, ColumnService.NameMax),
                Order = order,
                WipLimit = r.WipLimit,
                IsDoneColumn = r.IsDoneColumn
            };
        }).ToList();
    }

    private static List<Label> ValidNewLabels(List<LabelRequest> requests)
    {
        EnsureNoNullItem(requests, "標籤");
        var result = requests.Select(LabelService.Validate).Select(x => new Label { Name = x.Name, Color = x.Color }).ToList();
        if (result.Select(l => l.Name).Distinct(StringComparer.OrdinalIgnoreCase).Count() != result.Count)
            throw new BusinessRuleException("標籤名稱不可重複（不分大小寫）。");
        return result;
    }

    private static List<Milestone> ValidNewMilestones(List<MilestoneRequest> requests)
    {
        EnsureNoNullItem(requests, "里程碑");
        var result = requests
            .Select(r => new Milestone { Name = MilestoneService.ValidName(r.Name), DueDate = r.DueDate!.Value })
            .ToList();
        if (result.Select(m => m.Name).Distinct(StringComparer.OrdinalIgnoreCase).Count() != result.Count)
            throw new BusinessRuleException("里程碑名稱不可重複（不分大小寫）。");
        return result;
    }

    private static void EnsureNoNullItem<T>(IEnumerable<T> items, string name) where T : class
    {
        if (items.Any(item => item is null)) throw new BusinessRuleException($"{name}清單含有空白項目。");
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
        foreach (var milestone in milestones.Find(m => m.BoardId == boardId)) milestones.Delete(milestone.Id);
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
            labels.Find(l => l.BoardId == board.Id).OrderBy(l => l.Id).Select(LabelDto.From).ToList(),
            milestones.Find(m => m.BoardId == board.Id).OrderBy(m => m.DueDate).ThenBy(m => m.Id)
                .Select(MilestoneDto.From).ToList());
    }
}
