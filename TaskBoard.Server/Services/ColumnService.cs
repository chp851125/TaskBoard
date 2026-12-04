using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IColumnService
{
    ColumnDto Create(int boardId, string name);
    ColumnDto Rename(int boardId, int columnId, string name);
    /// <summary>把欄位移到 0 起算的新位置，回傳重新排序後的全部欄位。</summary>
    IReadOnlyList<ColumnDto> Move(int boardId, int columnId, int order);
    /// <summary>null 表示不限；完成欄不可設定。</summary>
    ColumnDto SetWipLimit(int boardId, int columnId, int? wipLimit);
    /// <summary>完成欄不可刪；欄位內有任何卡片（含已封存）不可刪（B3）。</summary>
    void Delete(int boardId, int columnId);
}

public class ColumnService(
    IRepository<BoardColumn> columns,
    IRepository<Card> cards,
    IBoardAccess access) : IColumnService
{
    public const int NameMax = 30;
    private static readonly object Gate = new();

    public ColumnDto Create(int boardId, string name)
    {
        access.Require(boardId, BoardRole.Owner);
        var text = InputRules.RequiredText(name, "欄位名稱", 1, NameMax);
        lock (Gate)
        {
            var count = columns.Find(c => c.BoardId == boardId).Count;
            // 新欄位排在最後，且絕不是完成欄（每個看板只能有一個完成欄）。
            var column = columns.Add(new BoardColumn { BoardId = boardId, Name = text, Order = count, WipLimit = null, IsDoneColumn = false });
            return ColumnDto.From(column);
        }
    }

    public ColumnDto Rename(int boardId, int columnId, string name)
    {
        access.Require(boardId, BoardRole.Owner);
        var text = InputRules.RequiredText(name, "欄位名稱", 1, NameMax);
        var column = FindColumn(boardId, columnId);
        column.Name = text;
        columns.Update(column);
        return ColumnDto.From(column);
    }

    public IReadOnlyList<ColumnDto> Move(int boardId, int columnId, int order)
    {
        access.Require(boardId, BoardRole.Owner);
        lock (Gate)
        {
            var ordered = columns.Find(c => c.BoardId == boardId).OrderBy(c => c.Order).ToList();
            var column = ordered.FirstOrDefault(c => c.Id == columnId) ?? throw new NotFoundException("找不到指定的欄位。");
            if (order < 0 || order >= ordered.Count)
                throw new BusinessRuleException($"目標順序須介於 0 到 {ordered.Count - 1}。");

            ordered.Remove(column);
            ordered.Insert(order, column);
            Renumber(ordered);
            return ordered.Select(ColumnDto.From).ToList();
        }
    }

    public ColumnDto SetWipLimit(int boardId, int columnId, int? wipLimit)
    {
        access.Require(boardId, BoardRole.Owner);
        var column = FindColumn(boardId, columnId);
        EnsureWipLimit(wipLimit, column.IsDoneColumn);
        column.WipLimit = wipLimit;
        columns.Update(column);
        return ColumnDto.From(column);
    }

    public void Delete(int boardId, int columnId)
    {
        access.Require(boardId, BoardRole.Owner);
        lock (Gate)
        lock (CardWriteGate.Sync) // 避免檢查「欄位無卡片」後又有卡片移入
        {
            var column = FindColumn(boardId, columnId);
            if (column.IsDoneColumn)
                throw new BusinessRuleException("完成欄不可刪除，每個看板必須有一個完成欄。");
            if (cards.Find(c => c.ColumnId == columnId).Any())
                throw new BusinessRuleException("欄位內仍有卡片（含已封存），請先移走或刪除卡片後再刪除欄位。");

            columns.Delete(columnId);
            // 刪除後 Order 重新壓成連續。
            Renumber(columns.Find(c => c.BoardId == boardId).OrderBy(c => c.Order).ToList());
        }
    }

    /// <summary>WIP 上限須為 null 或 ≥1；完成欄只能是 null（B3）。建立看板時共用。</summary>
    public static void EnsureWipLimit(int? wipLimit, bool isDoneColumn)
    {
        if (wipLimit is null) return;
        if (isDoneColumn)
            throw new BusinessRuleException("完成欄不可設定 WIP 上限。");
        if (wipLimit < 1)
            throw new BusinessRuleException("WIP 上限須為 1 以上的整數，或留空表示不限。");
    }

    private void Renumber(List<BoardColumn> ordered)
    {
        for (var i = 0; i < ordered.Count; i++)
        {
            if (ordered[i].Order == i) continue;
            ordered[i].Order = i;
            columns.Update(ordered[i]);
        }
    }

    private BoardColumn FindColumn(int boardId, int columnId)
    {
        var column = columns.GetById(columnId);
        if (column is null || column.BoardId != boardId) throw new NotFoundException("找不到指定的欄位。");
        return column;
    }
}
