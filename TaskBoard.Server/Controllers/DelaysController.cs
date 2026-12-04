using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/delays")]
public class DelaysController(IDelayReportService reports) : ControllerBase
{
    /// <summary>省略 boardId 代表所有可見看板。</summary>
    [HttpGet]
    public ActionResult<DelayReportDto> Get([FromQuery] int? boardId) => reports.GetReport(boardId);
}
