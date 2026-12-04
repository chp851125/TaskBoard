using System.ComponentModel.DataAnnotations;
using TaskBoard.Server.Models;

namespace TaskBoard.Server.Dtos;

// ---- 回應 ----

public record CommentDto(int Id, int CardId, int AuthorId, string AuthorName, string Content, DateTime CreatedAt)
{
    public static CommentDto From(Comment c, string authorName) =>
        new(c.Id, c.CardId, c.AuthorId, authorName, c.Content, c.CreatedAt);
}

// ---- 請求 ----

public class CreateCommentRequest
{
    [Required(ErrorMessage = "請輸入留言內容。")]
    public string Content { get; set; } = "";
}
