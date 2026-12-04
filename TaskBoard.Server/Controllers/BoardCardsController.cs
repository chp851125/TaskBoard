using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskBoard.Server.Dtos;
using TaskBoard.Server.Services;

namespace TaskBoard.Server.Controllers;

[ApiController]
[Authorize]
[Route("api/boards/{boardId:int}/cards")]
public class BoardCardsController(ICardService cards) : ControllerBase
{
    [HttpGet]
    public ActionResult<IReadOnlyList<CardDto>> GetAll(int boardId, [FromQuery] CardFilter filter) =>
        Ok(cards.GetCards(boardId, filter));

    [HttpGet("archived")]
    public ActionResult<IReadOnlyList<CardDto>> GetArchived(int boardId) => Ok(cards.GetArchivedCards(boardId));

    [HttpGet("{cardId:int}")]
    public ActionResult<CardDto> Get(int boardId, int cardId) => cards.GetCard(boardId, cardId);

    [HttpPost]
    public ActionResult<CardDto> Create(int boardId, CreateCardRequest request)
    {
        var card = cards.Create(boardId, request);
        return CreatedAtAction(nameof(Get), new { boardId, cardId = card.Id }, card);
    }

    [HttpPut("{cardId:int}")]
    public ActionResult<CardDto> Update(int boardId, int cardId, UpdateCardRequest request) =>
        cards.Update(boardId, cardId, request);

    [HttpPut("{cardId:int}/move")]
    public ActionResult<CardDto> Move(int boardId, int cardId, MoveCardRequest request) =>
        cards.Move(boardId, cardId, request);

    [HttpPost("{cardId:int}/archive")]
    public ActionResult<CardDto> Archive(int boardId, int cardId) => cards.Archive(boardId, cardId);

    [HttpPost("{cardId:int}/restore")]
    public ActionResult<CardDto> Restore(int boardId, int cardId) => cards.Restore(boardId, cardId);
}
