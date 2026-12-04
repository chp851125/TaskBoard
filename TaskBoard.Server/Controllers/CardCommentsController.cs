using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards/{boardId:int}/cards/{cardId:int}/comments")]
public class CardCommentsController(ICommentService comments) : ControllerBase
{
    [HttpGet]
    public ActionResult<IReadOnlyList<CommentDto>> GetAll(int boardId, int cardId) =>
        Ok(comments.GetComments(boardId, cardId));

    [HttpPost]
    public ActionResult<CommentDto> Add(int boardId, int cardId, CreateCommentRequest request) =>
        StatusCode(StatusCodes.Status201Created, comments.Add(boardId, cardId, request));

    [HttpDelete("{commentId:int}")]
    public IActionResult Delete(int boardId, int cardId, int commentId)
    {
        comments.Delete(boardId, cardId, commentId);
        return NoContent();
    }
}
