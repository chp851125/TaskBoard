using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards/{boardId:int}")]
public class ActivitiesController(IActivityService activities) : ControllerBase
{
    [HttpGet("activities")]
    public ActionResult<PagedResult<ActivityLogDto>> GetByBoard(int boardId, [FromQuery] int page = 1) =>
        activities.GetByBoard(boardId, page);

    [HttpGet("cards/{cardId:int}/activities")]
    public ActionResult<IReadOnlyList<ActivityLogDto>> GetByCard(int boardId, int cardId) =>
        Ok(activities.GetByCard(boardId, cardId));
}
