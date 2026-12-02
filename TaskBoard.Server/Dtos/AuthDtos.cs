using System.ComponentModel.DataAnnotations;
using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dtos;

public class LoginRequest
{
    [Required(ErrorMessage = "請輸入帳號。")]
    public string Username { get; set; } = "";

    [Required(ErrorMessage = "請輸入密碼。")]
    public string Password { get; set; } = "";
}

public record UserDto(int Id, string Username, string DisplayName, GlobalRole Role)
{
    public static UserDto From(User u) => new(u.Id, u.Username, u.DisplayName, u.Role);
}

public record LoginResponse(string Token, DateTime ExpiresAt, UserDto User);
