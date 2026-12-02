using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public record BoardAccessResult(Board Board, BoardRole Role);

/// <summary>
/// 看板權限判斷的唯一入口（B1、B2）。其他 Service 一律透過它取得看板與有效角色。
/// 非成員且非 Admin → 404（看板對其不可見）；角色不足 → 403；Admin 一律視為 Owner。
/// </summary>
public interface IBoardAccess
{
    /// <summary>要求目前使用者至少具備 <paramref name="minimum"/> 角色（Owner 最高）。</summary>
    BoardAccessResult Require(int boardId, BoardRole minimum);
}

public class BoardAccess(IRepository<Board> boards, IRepository<BoardMember> members, ICurrentUser currentUser) : IBoardAccess
{
    public BoardAccessResult Require(int boardId, BoardRole minimum)
    {
        var userId = currentUser.Id;
        var board = boards.GetById(boardId) ?? throw new NotFoundException("找不到指定的看板。");

        BoardRole role;
        if (currentUser.IsAdmin)
        {
            role = BoardRole.Owner;
        }
        else
        {
            var member = members.Find(m => m.BoardId == boardId && m.UserId == userId).FirstOrDefault()
                ?? throw new NotFoundException("找不到指定的看板。");
            role = member.Role;
        }

        // BoardRole 數值越小權限越高：Owner=0、Editor=1、Viewer=2
        if (role > minimum)
            throw new ForbiddenException(minimum == BoardRole.Owner
                ? "只有看板擁有者或系統管理員可以執行此操作。"
                : "您在此看板的角色沒有權限執行此操作。");

        return new BoardAccessResult(board, role);
    }
}
