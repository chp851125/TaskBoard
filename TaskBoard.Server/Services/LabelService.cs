using System.Text.RegularExpressions;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface ILabelService
{
    IReadOnlyList<LabelDto> GetLabels(int boardId);
    LabelDto Create(int boardId, LabelRequest request);
    LabelDto Update(int boardId, int labelId, LabelRequest request);
    /// <summary>同步從該看板所有卡片移除此標籤（B11）。</summary>
    void Delete(int boardId, int labelId);
}

public partial class LabelService(
    IRepository<Label> labels,
    IRepository<Card> cards,
    IBoardAccess access) : ILabelService
{
    public const int NameMax = 20;
    private static readonly object Gate = new();

    [GeneratedRegex("^#[0-9a-fA-F]{6}$")]
    private static partial Regex ColorPattern();

    public IReadOnlyList<LabelDto> GetLabels(int boardId)
    {
        access.Require(boardId, BoardRole.Viewer);
        return labels.Find(l => l.BoardId == boardId).OrderBy(l => l.Id).Select(LabelDto.From).ToList();
    }

    public LabelDto Create(int boardId, LabelRequest request)
    {
        access.Require(boardId, BoardRole.Owner);
        var (name, color) = Validate(request);
        lock (Gate)
        {
            EnsureUnique(boardId, name, exceptId: null);
            return LabelDto.From(labels.Add(new Label { BoardId = boardId, Name = name, Color = color }));
        }
    }

    public LabelDto Update(int boardId, int labelId, LabelRequest request)
    {
        access.Require(boardId, BoardRole.Owner);
        var (name, color) = Validate(request);
        lock (Gate)
        {
            var label = FindLabel(boardId, labelId);
            EnsureUnique(boardId, name, exceptId: labelId);
            label.Name = name;
            label.Color = color;
            labels.Update(label);
            return LabelDto.From(label);
        }
    }

    public void Delete(int boardId, int labelId)
    {
        access.Require(boardId, BoardRole.Owner);
        lock (Gate)
        lock (CardWriteGate.Sync)
        {
            FindLabel(boardId, labelId);
            foreach (var card in cards.Find(c => c.BoardId == boardId && c.LabelIds.Contains(labelId)))
            {
                card.LabelIds.RemoveAll(id => id == labelId);
                card.UpdatedAt = DateTime.UtcNow;
                card.Version++; // B10
                cards.Update(card);
            }
            labels.Delete(labelId);
        }
    }

    /// <summary>名稱與顏色的格式檢查（建立看板時共用）。</summary>
    public static (string Name, string Color) Validate(LabelRequest request)
    {
        var name = InputRules.RequiredText(request.Name, "標籤名稱", 1, NameMax);
        var color = (request.Color ?? "").Trim();
        if (!ColorPattern().IsMatch(color))
            throw new BusinessRuleException("標籤顏色格式須為 #RRGGBB。");
        return (name, color.ToLowerInvariant());
    }

    private void EnsureUnique(int boardId, string name, int? exceptId)
    {
        if (labels.Find(l => l.BoardId == boardId && l.Id != exceptId
                && string.Equals(l.Name, name, StringComparison.OrdinalIgnoreCase)).Any())
            throw new BusinessRuleException("此看板已有同名標籤（不分大小寫）。");
    }

    private Label FindLabel(int boardId, int labelId)
    {
        var label = labels.GetById(labelId);
        if (label is null || label.BoardId != boardId) throw new NotFoundException("找不到指定的標籤。");
        return label;
    }
}
