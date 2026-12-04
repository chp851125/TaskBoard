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
    IRepository<Milestone> milestones,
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
                && (filter.AssigneeId is not { } assignee || CardRules.IsAssignedTo(c, assignee))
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
            EnsureDateRange(request.StartDate, request.DueDate);
            var collaboratorIds = ValidAssignees(boardId, request.AssigneeId, request.CollaboratorIds);
            var predecessorIds = ValidPredecessors(boardId, card: null, request.PredecessorIds);
            EnsureMilestone(boardId, request.MilestoneId);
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
                StartDate = request.StartDate,
                DueDate = request.DueDate,
                AssigneeId = request.AssigneeId,
                CollaboratorIds = collaboratorIds,
                PredecessorIds = predecessorIds,
                MilestoneId = request.MilestoneId,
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
            EnsureDateRange(request.StartDate, request.DueDate);
            var collaboratorIds = ValidAssignees(boardId, request.AssigneeId, request.CollaboratorIds);
            var predecessorIds = ValidPredecessors(boardId, card, request.PredecessorIds);
            EnsureMilestone(boardId, request.MilestoneId);
            var labelIds = ValidLabels(boardId, request.LabelIds);

            var changed = new List<string>();
            if (card.Title != title) changed.Add("標題");
            if (card.Description != description) changed.Add("描述");
            if (card.Priority != priority) changed.Add("優先級");
            if (!SameIds(card.LabelIds, labelIds)) changed.Add("標籤");
            if (card.StartDate != request.StartDate) changed.Add("開始日期");
            if (!SameIds(card.PredecessorIds, predecessorIds)) changed.Add("前置任務");
            if (card.MilestoneId != request.MilestoneId) changed.Add("里程碑");
            var assigneeChanged = card.AssigneeId != request.AssigneeId || !SameIds(card.CollaboratorIds, collaboratorIds);
            var dueDateChanged = card.DueDate != request.DueDate;

            card.Title = title;
            card.Description = description;
            card.Priority = priority;
            card.LabelIds = labelIds;
            card.AssigneeId = request.AssigneeId;
            card.CollaboratorIds = collaboratorIds;
            card.PredecessorIds = predecessorIds;
            card.MilestoneId = request.MilestoneId;
            card.StartDate = request.StartDate;
            card.DueDate = request.DueDate;
            Touch(card);
            cards.Update(card);

            if (changed.Count > 0)
                activities.Record(card, ActivityType.CardUpdated, $"更新了卡片『{card.Title}』的{string.Join("、", changed)}");
            if (assigneeChanged)
                activities.Record(card, ActivityType.AssigneeChanged, card.AssigneeId is { } assignee
                    ? $"將卡片『{card.Title}』指派給『{DisplayName(assignee)}』{CollaboratorText(card)}"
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

    /// <summary>B4：主要負責人與協作者都須是看板成員。回傳整理後的協作者清單。</summary>
    private List<int> ValidAssignees(int boardId, int? assigneeId, List<int>? collaboratorIds)
    {
        var ids = (collaboratorIds ?? []).Distinct().ToList();
        if (ids.Count > 0 && assigneeId is null)
            throw new BusinessRuleException("指派協作者前，請先指定主要負責人。");
        if (assigneeId is { } primary && ids.Contains(primary))
            throw new BusinessRuleException("協作者不可包含主要負責人。");

        var memberIds = members.Find(m => m.BoardId == boardId).Select(m => m.UserId).ToHashSet();
        if (!ids.Concat(assigneeId is { } id ? [id] : []).All(memberIds.Contains))
            throw new BusinessRuleException("指派對象必須是此看板的成員。");
        return ids;
    }

    private static void EnsureDateRange(DateOnly? start, DateOnly? due)
    {
        if (start > due) throw new BusinessRuleException("開始日期不可晚於到期日。");
    }

    /// <summary>
    /// 前置任務須為同看板的其他卡片且不可形成循環；新加入的不可是已封存卡片。
    /// <paramref name="card"/> 為 null 代表新卡片（不可能形成循環）。需在 CardWriteGate 內呼叫。
    /// </summary>
    private List<int> ValidPredecessors(int boardId, Card? card, List<int>? predecessorIds)
    {
        var ids = (predecessorIds ?? []).Distinct().ToList();
        if (ids.Count == 0) return ids;

        var boardCards = cards.Find(c => c.BoardId == boardId).ToDictionary(c => c.Id);
        if (!ids.All(boardCards.ContainsKey))
            throw new BusinessRuleException("前置任務必須是此看板的卡片。");
        if (ids.Any(id => boardCards[id].IsArchived && card?.PredecessorIds.Contains(id) != true))
            throw new BusinessRuleException("不可將已封存的卡片設為前置任務。");
        if (card is null) return ids;
        if (ids.Contains(card.Id))
            throw new BusinessRuleException("卡片不可以自己作為前置任務。");

        var graph = boardCards.Values.ToDictionary(c => c.Id, c => c.Id == card.Id ? ids : c.PredecessorIds);
        if (CardRules.HasDependencyCycle(card.Id, graph))
            throw new BusinessRuleException("前置任務會形成循環（卡片互相等待），請重新選擇。");
        return ids;
    }

    private void EnsureMilestone(int boardId, int? milestoneId)
    {
        if (milestoneId is { } id && milestones.GetById(id)?.BoardId != boardId)
            throw new BusinessRuleException("里程碑必須屬於此看板。");
    }

    private static bool SameIds(IEnumerable<int> a, IEnumerable<int> b) => a.Order().SequenceEqual(b.Order());

    private string CollaboratorText(Card card) => card.CollaboratorIds.Count == 0
        ? ""
        : $"，協作者：{string.Join("、", card.CollaboratorIds.Select(DisplayName))}";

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

    private static CardDto ToDto(Card card, BoardColumn column) => CardDto.From(card, CardRules.IsOverdue(card, column));
}
