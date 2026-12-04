using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards/{boardId:int}/members")]
public class BoardMembersController(IBoardMemberService members) : ControllerBase
{
    [HttpGet("candidates")]
    public ActionResult<IReadOnlyList<MemberCandidateDto>> GetCandidates(int boardId) =>
        Ok(members.GetCandidates(boardId));

    [HttpPost]
    public ActionResult<BoardMemberDto> Add(int boardId, AddMemberRequest request)
    {
        var member = members.AddMember(boardId, request);
        return Created($"/api/boards/{boardId}", member);
    }

    [HttpPut("{userId:int}")]
    public ActionResult<BoardMemberDto> ChangeRole(int boardId, int userId, UpdateMemberRoleRequest request) =>
        members.ChangeRole(boardId, userId, request.Role!.Value);

    [HttpDelete("{userId:int}")]
    public IActionResult Remove(int boardId, int userId)
    {
        members.RemoveMember(boardId, userId);
        return NoContent();
    }
}
