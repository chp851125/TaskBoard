using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api")]
public class OverviewController(IOverviewService overview) : ControllerBase
{
    [HttpGet("dashboard")]
    public ActionResult<DashboardDto> GetDashboard() => overview.GetDashboard();

    [HttpGet("calendar")]
    public ActionResult<IReadOnlyList<OverviewCardDto>> GetCalendar(
        [FromQuery, Required(ErrorMessage = "請指定開始日期。")] DateOnly? from,
        [FromQuery, Required(ErrorMessage = "請指定結束日期。")] DateOnly? to) =>
        Ok(overview.GetCalendar(from!.Value, to!.Value));
}
