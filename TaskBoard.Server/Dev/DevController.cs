using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Dev;

/// <summary>
/// 開發用端點。非 Development 環境時由 <see cref="DevFeatureProvider"/> 移除，路由根本不存在。
/// </summary>
[ApiController]
[AllowAnonymous]
[Route("api/dev")]
public class DevController(IRepository<User> users, ITokenService tokens, DevDataService data) : ControllerBase
{
    [HttpGet("users")]
    public ActionResult<IReadOnlyList<UserDto>> GetUsers() =>
        users.GetAll().Select(UserDto.From).ToList();

    [HttpPost("switch-user/{userId:int}")]
    public ActionResult<LoginResponse> SwitchUser(int userId)
    {
        var user = users.GetById(userId) ?? throw new NotFoundException("找不到指定的使用者。");
        return tokens.CreateToken(user);
    }

    [HttpPost("reset")]
    public ActionResult<SeedVerifyReport> Reset()
    {
        var report = data.Reset();
        if (!report.Passed)
            return Problem(
                title: "Mock 資料驗證失敗",
                detail: string.Join("；", report.Checks.Where(c => !c.Passed).Select(c => $"{c.Name}（{c.Detail}）")),
                statusCode: StatusCodes.Status500InternalServerError);
        return report;
    }
}
