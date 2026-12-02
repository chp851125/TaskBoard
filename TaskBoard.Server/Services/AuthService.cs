using TaskBoard.Server.Dtos;
using TaskBoard.Server.Exceptions;
using TaskBoard.Server.Infrastructure;
using TaskBoard.Server.Models;
using TaskBoard.Server.Repositories;

namespace TaskBoard.Server.Services;

public interface IAuthService
{
    LoginResponse Login(string username, string password);
    UserDto GetMe();
}

public class AuthService(IRepository<User> users, ITokenService tokens, ICurrentUser currentUser) : IAuthService
{
    public LoginResponse Login(string username, string password)
    {
        var name = username.Trim();
        var user = users.Find(u => string.Equals(u.Username, name, StringComparison.OrdinalIgnoreCase)).FirstOrDefault();
        // 帳號不存在與密碼錯誤回同一則訊息，避免洩漏帳號是否存在。
        if (user is null || !PasswordHasher.Verify(password, user.PasswordHash))
            throw new UnauthorizedException("帳號或密碼錯誤。");
        return tokens.CreateToken(user);
    }

    public UserDto GetMe()
    {
        var user = users.GetById(currentUser.Id) ?? throw new UnauthorizedException("登入者已不存在，請重新登入。");
        return UserDto.From(user);
    }
}
