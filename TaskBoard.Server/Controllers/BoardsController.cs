using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards")]
public class BoardsController(IBoardService boards) : ControllerBase
{
    [HttpGet]
    public ActionResult<IReadOnlyList<BoardSummaryDto>> GetMine() => Ok(boards.GetMyBoards());

    [HttpGet("{boardId:int}")]
    public ActionResult<BoardDetailDto> Get(int boardId) => boards.GetBoard(boardId);

    [HttpGet("member-candidates")]
    public ActionResult<IReadOnlyList<MemberCandidateDto>> GetNewBoardCandidates() =>
        Ok(boards.GetNewBoardCandidates());

    [HttpPost]
    public ActionResult<BoardDetailDto> Create(CreateBoardRequest request)
    {
        var board = boards.CreateBoard(request);
        return CreatedAtAction(nameof(Get), new { boardId = board.Id }, board);
    }

    [HttpPut("{boardId:int}")]
    public ActionResult<BoardDetailDto> Update(int boardId, BoardRequest request) => boards.UpdateBoard(boardId, request);

    [HttpDelete("{boardId:int}")]
    public IActionResult Delete(int boardId)
    {
        boards.DeleteBoard(boardId);
        return NoContent();
    }
}
