using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards/{boardId:int}/columns")]
public class BoardColumnsController(IColumnService columns) : ControllerBase
{
    [HttpPost]
    public ActionResult<ColumnDto> Create(int boardId, ColumnNameRequest request)
    {
        var column = columns.Create(boardId, request.Name);
        return Created($"/api/boards/{boardId}", column);
    }

    [HttpPut("{columnId:int}")]
    public ActionResult<ColumnDto> Rename(int boardId, int columnId, ColumnNameRequest request) =>
        columns.Rename(boardId, columnId, request.Name);

    [HttpPut("{columnId:int}/order")]
    public ActionResult<IReadOnlyList<ColumnDto>> Move(int boardId, int columnId, MoveColumnRequest request) =>
        Ok(columns.Move(boardId, columnId, request.Order!.Value));

    [HttpPut("{columnId:int}/wip-limit")]
    public ActionResult<ColumnDto> SetWipLimit(int boardId, int columnId, SetWipLimitRequest request) =>
        columns.SetWipLimit(boardId, columnId, request.WipLimit);

    [HttpDelete("{columnId:int}")]
    public IActionResult Delete(int boardId, int columnId)
    {
        columns.Delete(boardId, columnId);
        return NoContent();
    }
}
