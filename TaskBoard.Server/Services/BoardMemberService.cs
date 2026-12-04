using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IBoardMemberService
{
    /// <summary>尚未加入此看板的使用者，供 Owner 挑選新成員。</summary>
    IReadOnlyList<MemberCandidateDto> GetCandidates(int boardId);
    BoardMemberDto AddMember(int boardId, AddMemberRequest request);
    BoardMemberDto ChangeRole(int boardId, int userId, BoardRole role);
    /// <summary>
    /// 不可移除最後一位 Owner；被移除者會從卡片的負責人與協作者中移除（主要負責人由第一位協作者遞補），
    /// 並寫入活動紀錄（B9）。
    /// </summary>
    void RemoveMember(int boardId, int userId);
}

public class BoardMemberService(
    IRepository<BoardMember> members,
    IRepository<User> users,
    IRepository<Card> cards,
    IRepository<ActivityLog> logs,
    ICurrentUser currentUser,
    IBoardAccess access) : IBoardMemberService
{
    // 「最後一位 Owner」檢查與寫入需整段互斥，避免兩個請求同時降級/移除不同 Owner。
    private static readonly object Gate = new();

    public IReadOnlyList<MemberCandidateDto> GetCandidates(int boardId)
    {
        access.Require(boardId, BoardRole.Owner);
        var memberIds = members.Find(m => m.BoardId == boardId).Select(m => m.UserId).ToHashSet();
        return users.Find(u => !memberIds.Contains(u.Id))
            .OrderBy(u => u.DisplayName, StringComparer.Ordinal)
            .Select(MemberCandidateDto.From)
            .ToList();
    }

    public BoardMemberDto AddMember(int boardId, AddMemberRequest request)
    {
        access.Require(boardId, BoardRole.Owner);
        var userId = request.UserId!.Value;
        var user = users.GetById(userId) ?? throw new BusinessRuleException("指定的使用者不存在。");
        var role = ValidRole(request.Role!.Value);

        lock (Gate)
        {
            if (members.Find(m => m.BoardId == boardId && m.UserId == userId).Any())
                throw new BusinessRuleException("該使用者已是此看板的成員。");
            var member = members.Add(new BoardMember { BoardId = boardId, UserId = userId, Role = role });
            return BoardMemberDto.From(member, user);
        }
    }

    public BoardMemberDto ChangeRole(int boardId, int userId, BoardRole role)
    {
        access.Require(boardId, BoardRole.Owner);
        ValidRole(role);

        lock (Gate)
        {
            var member = FindMember(boardId, userId);
            if (member.Role == BoardRole.Owner && role != BoardRole.Owner && IsLastOwner(boardId))
                throw new BusinessRuleException("看板至少要有一位擁有者，無法降級最後一位擁有者。");
            member.Role = role;
            members.Update(member);
            return BoardMemberDto.From(member, users.GetById(userId)!);
        }
    }

    public void RemoveMember(int boardId, int userId)
    {
        access.Require(boardId, BoardRole.Owner);

        lock (Gate)
        lock (CardWriteGate.Sync)
        {
            var member = FindMember(boardId, userId);
            if (member.Role == BoardRole.Owner && IsLastOwner(boardId))
                throw new BusinessRuleException("看板至少要有一位擁有者，無法移除最後一位擁有者。");

            var name = users.GetById(userId)?.DisplayName ?? $"使用者 {userId}";
            var actorId = currentUser.Id;
            // 先寫活動紀錄，再清空指派（含已封存卡片）；最後才移除成員，中途失敗可重試。
            foreach (var card in cards.Find(c => c.BoardId == boardId && CardRules.IsAssignedTo(c, userId)))
            {
                string result;
                card.CollaboratorIds.Remove(userId);
                if (card.AssigneeId != userId)
                    result = "已從協作者中移除";
                else if (card.CollaboratorIds.Count > 0)
                {
                    var next = card.CollaboratorIds[0];
                    card.CollaboratorIds.RemoveAt(0);
                    card.AssigneeId = next;
                    result = $"的主要負責人改由「{users.GetById(next)?.DisplayName ?? $"使用者 {next}"}」遞補";
                }
                else
                {
                    card.AssigneeId = null;
                    result = "的指派已清空";
                }

                logs.Add(new ActivityLog
                {
                    BoardId = boardId,
                    CardId = card.Id,
                    ActorId = actorId,
                    Type = ActivityType.AssigneeChanged,
                    Description = $"成員「{name}」已被移出看板，卡片「{card.Title}」{result}。",
                    CreatedAt = DateTime.UtcNow
                });
                card.UpdatedAt = DateTime.UtcNow;
                card.Version++; // B10：讓持有舊版本的使用者收到衝突
                cards.Update(card);
            }
            members.Delete(member.Id);
        }
    }

    private static BoardRole ValidRole(BoardRole role) =>
        Enum.IsDefined(role) ? role : throw new BusinessRuleException("看板角色不正確。");

    private BoardMember FindMember(int boardId, int userId) =>
        members.Find(m => m.BoardId == boardId && m.UserId == userId).FirstOrDefault()
        ?? throw new NotFoundException("該使用者不是此看板的成員。");

    private bool IsLastOwner(int boardId) =>
        members.Find(m => m.BoardId == boardId && m.Role == BoardRole.Owner).Count == 1;
}
