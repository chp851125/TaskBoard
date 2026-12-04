using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface ICardService
{
    /// <summary>看板未封存卡片（套用篩選條件），依欄位順序、卡片順序排列。</summary>
    IReadOnlyList<CardDto> GetCards(int boardId, CardFilter filter);
    /// <summary>看板所有已封存卡片，最近更新者在前。</summary>
    IReadOnlyList<CardDto> GetArchivedCards(int boardId);
    CardDto GetCard(int boardId, int cardId);
    /// <summary>新卡片排在欄位最後；受 WIP 限制（B3、B4）。</summary>
    CardDto Create(int boardId, CreateCardRequest request);
    CardDto Update(int boardId, int cardId, UpdateCardRequest request);
    /// <summary>跨欄或同欄改順序（B3、B5、B10）。</summary>
    CardDto Move(int boardId, int cardId, MoveCardRequest request);
    CardDto Archive(int boardId, int cardId);
    /// <summary>還原到原欄位原順序；受 WIP 限制（B7）。</summary>
    CardDto Restore(int boardId, int cardId);
}

public class CardService(
    IRepository<Card> cards,
    IRepository<BoardColumn> columns,
    IRepository<BoardMember> members,
    IRepository<Label> labels,
    IRepository<User> users,
    IActivityService activities,
    IBoardAccess access) : ICardService
{
    public const int TitleMax = 100;
    public const int DescriptionMax = 2000;

    public IReadOnlyList<CardDto> GetCards(int boardId, CardFilter filter)
    {
        access.Require(boardId, BoardRole.Viewer);
        var priority = ParsePriority(filter.Priority);
        var keyword = filter.Keyword?.Trim();

        var columnMap = columns.Find(c => c.BoardId == boardId).ToDictionary(c => c.Id);
        return cards.Find(c => c.BoardId == boardId && !c.IsArchived
                && (filter.AssigneeId is not { } assignee || c.AssigneeId == assignee)
                && (filter.LabelId is not { } label || c.LabelIds.Contains(label))
                && (priority is null || c.Priority == priority)
                && (string.IsNullOrEmpty(keyword)
                    || c.Title.Contains(keyword, StringComparison.OrdinalIgnoreCase)
                    || c.Description.Contains(keyword, StringComparison.OrdinalIgnoreCase)))
            .OrderBy(c => columnMap[c.ColumnId].Order).ThenBy(c => c.Order)
            .Select(c => ToDto(c, columnMap[c.ColumnId]))
            .Where(d => filter.IsOverdue is not { } overdue || d.IsOverdue == overdue) // B6 於 DTO 計算
            .ToList();
    }

    public IReadOnlyList<CardDto> GetArchivedCards(int boardId)
    {
        access.Require(boardId, BoardRole.Viewer);
        var columnMap = columns.Find(c => c.BoardId == boardId).ToDictionary(c => c.Id);
        return cards.Find(c => c.BoardId == boardId && c.IsArchived)
            .OrderByDescending(c => c.UpdatedAt).ThenByDescending(c => c.Id)
            .Select(c => ToDto(c, columnMap[c.ColumnId]))
            .ToList();
    }

    public CardDto GetCard(int boardId, int cardId)
    {
        access.Require(boardId, BoardRole.Viewer);
        return ToDto(FindCard(boardId, cardId));
    }

    public CardDto Create(int boardId, CreateCardRequest request)
    {
        access.Require(boardId, BoardRole.Editor);
        var title = InputRules.RequiredText(request.Title, "卡片標題", 1, TitleMax);
        var description = InputRules.OptionalText(request.Description, "卡片描述", DescriptionMax);
        var priority = ValidPriority(request.Priority ?? CardPriority.Medium);

        lock (CardWriteGate.Sync)
        {
            var column = FindTargetColumn(boardId, request.ColumnId!.Value);
            EnsureAssignee(boardId, request.AssigneeId);
            var labelIds = ValidLabels(boardId, request.LabelIds);
            var inColumn = cards.Find(c => c.ColumnId == column.Id);
            EnsureWipRoom(column, inColumn);

            var now = DateTime.UtcNow;
            var card = cards.Add(new Card
            {
                BoardId = boardId,
                ColumnId = column.Id,
                Order = inColumn.Count, // Order 含已封存卡片且連續，因此 Count 即為最後位置
                Title = title,
                Description = description,
                Priority = priority,
                DueDate = request.DueDate,
                AssigneeId = request.AssigneeId,
                LabelIds = labelIds,
                CompletedAt = column.IsDoneColumn ? now : null,
                CreatedAt = now,
                UpdatedAt = now,
                Version = 1
            });
            activities.Record(card, ActivityType.CardCreated, $"建立了卡片『{card.Title}』");
            return ToDto(card, column);
        }
    }

    public CardDto Update(int boardId, int cardId, UpdateCardRequest request)
    {
        access.Require(boardId, BoardRole.Editor);

        lock (CardWriteGate.Sync)
        {
            var card = FindCard(boardId, cardId);
            EnsureVersion(card, request.Version!.Value);
            EnsureNotArchived(card);

            var title = InputRules.RequiredText(request.Title, "卡片標題", 1, TitleMax);
            var description = InputRules.OptionalText(request.Description, "卡片描述", DescriptionMax);
            var priority = ValidPriority(request.Priority!.Value);
            EnsureAssignee(boardId, request.AssigneeId);
            var labelIds = ValidLabels(boardId, request.LabelIds);

            var changed = new List<string>();
            if (card.Title != title) changed.Add("標題");
            if (card.Description != description) changed.Add("描述");
            if (card.Priority != priority) changed.Add("優先級");
            if (!card.LabelIds.Order().SequenceEqual(labelIds.Order())) changed.Add("標籤");
            var assigneeChanged = card.AssigneeId != request.AssigneeId;
            var dueDateChanged = card.DueDate != request.DueDate;

            card.Title = title;
            card.Description = description;
            card.Priority = priority;
            card.LabelIds = labelIds;
            card.AssigneeId = request.AssigneeId;
            card.DueDate = request.DueDate;
            Touch(card);
            cards.Update(card);

            if (changed.Count > 0)
                activities.Record(card, ActivityType.CardUpdated, $"更新了卡片『{card.Title}』的{string.Join("、", changed)}");
            if (assigneeChanged)
                activities.Record(card, ActivityType.AssigneeChanged, card.AssigneeId is { } assignee
                    ? $"將卡片『{card.Title}』指派給『{DisplayName(assignee)}』"
                    : $"取消了卡片『{card.Title}』的指派");
            if (dueDateChanged)
                activities.Record(card, ActivityType.DueDateChanged, card.DueDate is { } due
                    ? $"將卡片『{card.Title}』的到期日設為 {due:yyyy-MM-dd}"
                    : $"清除了卡片『{card.Title}』的到期日");

            return ToDto(card);
        }
    }

    public CardDto Move(int boardId, int cardId, MoveCardRequest request)
    {
        access.Require(boardId, BoardRole.Editor);

        lock (CardWriteGate.Sync)
        {
            var card = FindCard(boardId, cardId);
            EnsureVersion(card, request.Version!.Value);
            EnsureNotArchived(card);

            var target = FindTargetColumn(boardId, request.TargetColumnId!.Value);
            var sourceColumnId = card.ColumnId;
            var crossColumn = target.Id != sourceColumnId;

            // 目標欄的其他卡片（含已封存，Order 需整欄連續）；位置索引只算未封存者。
            var siblings = cards.Find(c => c.ColumnId == target.Id && c.Id != card.Id).OrderBy(c => c.Order).ToList();
            if (crossColumn) EnsureWipRoom(target, siblings);

            var visible = siblings.Where(c => !c.IsArchived).ToList();
            var index = request.TargetIndex!.Value;
            if (index < 0 || index > visible.Count)
                throw new BusinessRuleException($"目標位置須介於 0 到 {visible.Count}。");

            var positionChanged = crossColumn || visible.Count(c => c.Order < card.Order) != index;
            if (positionChanged)
            {
                siblings.Insert(index < visible.Count ? siblings.IndexOf(visible[index]) : siblings.Count, card);
                card.ColumnId = target.Id;
                if (crossColumn)
                    card.CompletedAt = target.IsDoneColumn ? DateTime.UtcNow : null; // B5
                card.Order = siblings.IndexOf(card);
            }
            Touch(card);
            cards.Update(card);

            if (positionChanged)
            {
                // 其他卡片只是跟著重新編號，不算內容修改，不動它們的 Version。
                Renumber(siblings);
                if (crossColumn)
                    Renumber(cards.Find(c => c.ColumnId == sourceColumnId).OrderBy(c => c.Order).ToList());
                activities.Record(card, ActivityType.CardMoved, crossColumn
                    ? $"將卡片移到『{target.Name}』"
                    : $"調整了卡片在『{target.Name}』的順序");
            }

            return ToDto(card, target);
        }
    }

    public CardDto Archive(int boardId, int cardId)
    {
        access.Require(boardId, BoardRole.Editor);

        lock (CardWriteGate.Sync)
        {
            var card = FindCard(boardId, cardId);
            if (card.IsArchived) throw new BusinessRuleException("卡片已經封存。");

            card.IsArchived = true;
            Touch(card);
            cards.Update(card);
            activities.Record(card, ActivityType.CardArchived, $"封存了卡片『{card.Title}』");
            return ToDto(card);
        }
    }

    public CardDto Restore(int boardId, int cardId)
    {
        access.Require(boardId, BoardRole.Editor);

        lock (CardWriteGate.Sync)
        {
            var card = FindCard(boardId, cardId);
            if (!card.IsArchived) throw new BusinessRuleException("卡片未封存，不需要還原。");

            var column = FindTargetColumn(boardId, card.ColumnId);
            EnsureWipRoom(column, cards.Find(c => c.ColumnId == column.Id));

            card.IsArchived = false;
            Touch(card);
            cards.Update(card);
            activities.Record(card, ActivityType.CardRestored, $"還原了卡片『{card.Title}』");
            return ToDto(card, column);
        }
    }

    // ---- 內部 ----

    private Card FindCard(int boardId, int cardId)
    {
        var card = cards.GetById(cardId);
        if (card is null || card.BoardId != boardId) throw new NotFoundException("找不到指定的卡片。");
        return card;
    }

    private BoardColumn FindTargetColumn(int boardId, int columnId)
    {
        var column = columns.GetById(columnId);
        if (column is null || column.BoardId != boardId) throw new BusinessRuleException("指定的欄位不屬於此看板。");
        return column;
    }

    /// <summary>B10：版本不符回 409 並附目前的卡片。</summary>
    private void EnsureVersion(Card card, int version)
    {
        if (card.Version != version)
            throw new ConcurrencyException(ToDto(card), "卡片已被其他人更新，請重新載入後再試。");
    }

    private static void EnsureNotArchived(Card card)
    {
        if (card.IsArchived) throw new BusinessRuleException("已封存的卡片不可編輯或移動，請先還原。");
    }

    /// <summary>B3：未封存卡片數達上限時不可再加入。</summary>
    private static void EnsureWipRoom(BoardColumn column, IEnumerable<Card> inColumn)
    {
        if (column.WipLimit is { } limit && inColumn.Count(c => !c.IsArchived) >= limit)
            throw new BusinessRuleException($"欄位『{column.Name}』已達 WIP 上限（{limit}），無法再加入卡片。");
    }

    private static CardPriority ValidPriority(CardPriority priority) =>
        Enum.IsDefined(priority) ? priority : throw new BusinessRuleException("優先級不正確。");

    /// <summary>查詢字串的優先級：只接受名稱（不分大小寫）；空白代表不篩選。</summary>
    private static CardPriority? ParsePriority(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var name = Enum.GetNames<CardPriority>()
            .FirstOrDefault(n => n.Equals(value.Trim(), StringComparison.OrdinalIgnoreCase));
        return name is null ? throw new BusinessRuleException("優先級不正確。") : Enum.Parse<CardPriority>(name);
    }

    private void EnsureAssignee(int boardId, int? assigneeId)
    {
        if (assigneeId is { } id && !members.Find(m => m.BoardId == boardId && m.UserId == id).Any())
            throw new BusinessRuleException("指派對象必須是此看板的成員。");
    }

    private List<int> ValidLabels(int boardId, List<int>? labelIds)
    {
        var ids = (labelIds ?? []).Distinct().ToList();
        var boardLabels = labels.Find(l => l.BoardId == boardId).Select(l => l.Id).ToHashSet();
        if (!ids.All(boardLabels.Contains))
            throw new BusinessRuleException("標籤必須屬於此看板。");
        return ids;
    }

    private void Renumber(List<Card> ordered)
    {
        for (var i = 0; i < ordered.Count; i++)
        {
            if (ordered[i].Order == i) continue;
            ordered[i].Order = i;
            cards.Update(ordered[i]);
        }
    }

    private static void Touch(Card card)
    {
        card.Version++;
        card.UpdatedAt = DateTime.UtcNow;
    }

    private string DisplayName(int userId) => users.GetById(userId)?.DisplayName ?? $"使用者 {userId}";

    private CardDto ToDto(Card card) => ToDto(card, columns.GetById(card.ColumnId)!);

    /// <summary>B6：到期日早於今天（UTC），且不在完成欄、未封存。</summary>
    private static CardDto ToDto(Card card, BoardColumn column) => CardDto.From(card,
        !card.IsArchived && !column.IsDoneColumn
        && card.DueDate is { } due && due < DateOnly.FromDateTime(DateTime.UtcNow));
}
