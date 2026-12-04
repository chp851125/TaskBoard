using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IMilestoneService
{
    /// <summary>依日期排列。</summary>
    IReadOnlyList<MilestoneDto> GetMilestones(int boardId);
    MilestoneDto Create(int boardId, MilestoneRequest request);
    MilestoneDto Update(int boardId, int milestoneId, MilestoneRequest request);
    /// <summary>同步清除卡片上的里程碑（B12）。</summary>
    void Delete(int boardId, int milestoneId);
}

public class MilestoneService(
    IRepository<Milestone> milestones,
    IRepository<Card> cards,
    IBoardAccess access) : IMilestoneService
{
    public const int NameMax = 30;
    private static readonly object Gate = new();

    /// <summary>名稱長度檢查（建立看板時共用）。</summary>
    public static string ValidName(string name) => InputRules.RequiredText(name, "里程碑名稱", 1, NameMax);

    public IReadOnlyList<MilestoneDto> GetMilestones(int boardId)
    {
        access.Require(boardId, BoardRole.Viewer);
        return milestones.Find(m => m.BoardId == boardId)
            .OrderBy(m => m.DueDate).ThenBy(m => m.Id)
            .Select(MilestoneDto.From)
            .ToList();
    }

    public MilestoneDto Create(int boardId, MilestoneRequest request)
    {
        access.Require(boardId, BoardRole.Owner);
        var name = ValidName(request.Name);
        lock (Gate)
        {
            EnsureUnique(boardId, name, exceptId: null);
            return MilestoneDto.From(milestones.Add(new Milestone { BoardId = boardId, Name = name, DueDate = request.DueDate!.Value }));
        }
    }

    public MilestoneDto Update(int boardId, int milestoneId, MilestoneRequest request)
    {
        access.Require(boardId, BoardRole.Owner);
        var name = ValidName(request.Name);
        lock (Gate)
        {
            var milestone = FindMilestone(boardId, milestoneId);
            EnsureUnique(boardId, name, exceptId: milestoneId);
            milestone.Name = name;
            milestone.DueDate = request.DueDate!.Value;
            milestones.Update(milestone);
            return MilestoneDto.From(milestone);
        }
    }

    public void Delete(int boardId, int milestoneId)
    {
        access.Require(boardId, BoardRole.Owner);
        lock (Gate)
        lock (CardWriteGate.Sync)
        {
            FindMilestone(boardId, milestoneId);
            foreach (var card in cards.Find(c => c.BoardId == boardId && c.MilestoneId == milestoneId))
            {
                card.MilestoneId = null;
                card.UpdatedAt = DateTime.UtcNow;
                card.Version++; // B10
                cards.Update(card);
            }
            milestones.Delete(milestoneId);
        }
    }

    private void EnsureUnique(int boardId, string name, int? exceptId)
    {
        if (milestones.Find(m => m.BoardId == boardId && m.Id != exceptId
                && string.Equals(m.Name, name, StringComparison.OrdinalIgnoreCase)).Any())
            throw new BusinessRuleException("此看板已有同名里程碑（不分大小寫）。");
    }

    private Milestone FindMilestone(int boardId, int milestoneId)
    {
        var milestone = milestones.GetById(milestoneId);
        if (milestone is null || milestone.BoardId != boardId) throw new NotFoundException("找不到指定的里程碑。");
        return milestone;
    }
}
