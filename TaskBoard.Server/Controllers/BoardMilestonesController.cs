using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards/{boardId:int}/milestones")]
public class BoardMilestonesController(IMilestoneService milestones) : ControllerBase
{
    [HttpGet]
    public ActionResult<IReadOnlyList<MilestoneDto>> GetAll(int boardId) => Ok(milestones.GetMilestones(boardId));

    [HttpPost]
    public ActionResult<MilestoneDto> Create(int boardId, MilestoneRequest request)
    {
        var milestone = milestones.Create(boardId, request);
        return Created($"/api/boards/{boardId}/milestones", milestone);
    }

    [HttpPut("{milestoneId:int}")]
    public ActionResult<MilestoneDto> Update(int boardId, int milestoneId, MilestoneRequest request) =>
        milestones.Update(boardId, milestoneId, request);

    [HttpDelete("{milestoneId:int}")]
    public IActionResult Delete(int boardId, int milestoneId)
    {
        milestones.Delete(boardId, milestoneId);
        return NoContent();
    }
}
