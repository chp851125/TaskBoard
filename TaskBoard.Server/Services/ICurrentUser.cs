using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Models;

namespace TaskBoard.Server.Services;

/// <summary>目前請求的登入者。之後的 Service 一律透過它判斷權限。</summary>
public interface ICurrentUser
{
    bool IsAuthenticated { get; }
    /// <summary>未登入時丟 <see cref="UnauthorizedException"/>。</summary>
    int Id { get; }
    /// <summary>未登入時丟 <see cref="UnauthorizedException"/>。</summary>
    GlobalRole Role { get; }
    bool IsAdmin { get; }
}

public class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public const string RoleClaim = "role";

    private ClaimsPrincipal? Principal => accessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated == true;

    public int Id =>
        int.TryParse(Principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var id)
            ? id : throw new UnauthorizedException();

    public GlobalRole Role =>
        Enum.TryParse<GlobalRole>(Principal?.FindFirst(RoleClaim)?.Value, out var role)
            ? role : throw new UnauthorizedException();

    public bool IsAdmin => Role == GlobalRole.Admin;
}
