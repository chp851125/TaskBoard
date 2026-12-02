using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards/{boardId:int}/labels")]
public class BoardLabelsController(ILabelService labels) : ControllerBase
{
    [HttpGet]
    public ActionResult<IReadOnlyList<LabelDto>> GetAll(int boardId) => Ok(labels.GetLabels(boardId));

    [HttpPost]
    public ActionResult<LabelDto> Create(int boardId, LabelRequest request)
    {
        var label = labels.Create(boardId, request);
        return Created($"/api/boards/{boardId}/labels", label);
    }

    [HttpPut("{labelId:int}")]
    public ActionResult<LabelDto> Update(int boardId, int labelId, LabelRequest request) =>
        labels.Update(boardId, labelId, request);

    [HttpDelete("{labelId:int}")]
    public IActionResult Delete(int boardId, int labelId)
    {
        labels.Delete(boardId, labelId);
        return NoContent();
    }
}
