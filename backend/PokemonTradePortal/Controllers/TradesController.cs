using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PokemonTradePortal.Data;
using PokemonTradePortal.DTOs;
using PokemonTradePortal.Models;
using System.Security.Claims;

namespace PokemonTradePortal.Controllers;

[ApiController, Route("api/[controller]"), Authorize]
public class TradesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ILogger<TradesController> _logger;

    public TradesController(AppDbContext db, ILogger<TradesController> logger)
    {
        _db = db; _logger = logger;
    }

    private int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ActionResult<List<TradeOfferDto>>> GetMyTrades()
    {
        var trades = await _db.TradeOffers
            .Include(t => t.Sender).Include(t => t.Receiver)
            .Include(t => t.OfferedCards).ThenInclude(c => c.Owner)
            .Include(t => t.RequestedCards).ThenInclude(c => c.Owner)
            .Where(t => t.SenderId == CurrentUserId || t.ReceiverId == CurrentUserId)
            .OrderByDescending(t => t.CreatedAt).ToListAsync();
        return Ok(trades.Select(MapTrade).ToList());
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<TradeOfferDto>> GetTrade(int id)
    {
        var trade = await _db.TradeOffers
            .Include(t => t.Sender).Include(t => t.Receiver)
            .Include(t => t.OfferedCards).ThenInclude(c => c.Owner)
            .Include(t => t.RequestedCards).ThenInclude(c => c.Owner)
            .FirstOrDefaultAsync(t => t.Id == id);
        if (trade == null) return NotFound();
        if (trade.SenderId != CurrentUserId && trade.ReceiverId != CurrentUserId) return Forbid();
        return Ok(MapTrade(trade));
    }

    [HttpPost]
    public async Task<ActionResult<TradeOfferDto>> CreateOffer([FromBody] CreateTradeOfferRequest req)
    {
        if (req.ReceiverId == CurrentUserId)
            return BadRequest(new { message = "You cannot trade with yourself." });

        if (req.OfferedCardIds.Count == 0)
            return BadRequest(new { message = "You must offer at least one card." });

        if (req.OfferedCardIds.Count > 20 || req.RequestedCardIds.Count > 20)
            return BadRequest(new { message = "Trade offers are limited to 20 cards per side." });

        var offeredCards = await _db.Cards
            .Where(c => req.OfferedCardIds.Contains(c.Id) && c.OwnerId == CurrentUserId).ToListAsync();
        var requestedCards = await _db.Cards
            .Where(c => req.RequestedCardIds.Contains(c.Id) && c.OwnerId == req.ReceiverId).ToListAsync();

        if (offeredCards.Count != req.OfferedCardIds.Count)
            return BadRequest(new { message = "Some offered cards are invalid." });
        if (requestedCards.Count != req.RequestedCardIds.Count)
            return BadRequest(new { message = "Some requested cards are invalid." });

        var offeredIds = req.OfferedCardIds;
        var alreadyPledged = await _db.TradeOffers
            .Include(t => t.OfferedCards)
            .Where(t => t.Status == TradeStatus.Pending && t.SenderId == CurrentUserId)
            .SelectMany(t => t.OfferedCards)
            .AnyAsync(c => offeredIds.Contains(c.Id));
        if (alreadyPledged)
            return BadRequest(new { message = "One or more offered cards are already in a pending trade." });

        var trade = new TradeOffer
        {
            SenderId = CurrentUserId, ReceiverId = req.ReceiverId,
            Message = req.Message ?? string.Empty,
            OfferedCards = offeredCards, RequestedCards = requestedCards
        };
        _db.TradeOffers.Add(trade);
        await _db.SaveChangesAsync();
        await _db.Entry(trade).Reference(t => t.Sender).LoadAsync();
        await _db.Entry(trade).Reference(t => t.Receiver).LoadAsync();
        _logger.LogInformation("Trade offer created: {TradeId} from {SenderId} to {ReceiverId}",
            trade.Id, CurrentUserId, req.ReceiverId);
        return CreatedAtAction(nameof(GetTrade), new { id = trade.Id }, MapTrade(trade));
    }

    [HttpPut("{id}/respond")]
    public async Task<ActionResult<TradeOfferDto>> RespondToOffer(int id, [FromBody] TradeResponseRequest req)
    {
        var trade = await _db.TradeOffers
            .Include(t => t.Sender).Include(t => t.Receiver)
            .Include(t => t.OfferedCards).ThenInclude(c => c.Owner)
            .Include(t => t.RequestedCards).ThenInclude(c => c.Owner)
            .FirstOrDefaultAsync(t => t.Id == id);
        if (trade == null) return NotFound();
        if (trade.ReceiverId != CurrentUserId) return Forbid();
        if (trade.Status != TradeStatus.Pending)
            return BadRequest(new { message = "Trade is no longer pending." });

        trade.Status = req.Accept ? TradeStatus.Accepted : TradeStatus.Declined;
        trade.RespondedAt = DateTime.UtcNow;
        if (req.Accept)
        {
            foreach (var card in trade.OfferedCards) card.OwnerId = trade.ReceiverId;
            foreach (var card in trade.RequestedCards) card.OwnerId = trade.SenderId;
            trade.Sender.TradeCount++;
            trade.Receiver.TradeCount++;
        }
        await _db.SaveChangesAsync();
        return Ok(MapTrade(trade));
    }

    [HttpPut("{id}/cancel")]
    public async Task<IActionResult> CancelOffer(int id)
    {
        var trade = await _db.TradeOffers.FindAsync(id);
        if (trade == null) return NotFound();
        if (trade.SenderId != CurrentUserId) return Forbid();
        if (trade.Status != TradeStatus.Pending)
            return BadRequest(new { message = "Trade is no longer pending." });
        trade.Status = TradeStatus.Cancelled;
        trade.RespondedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return Ok();
    }

    private static PublicUserDto MapUser(User u) =>
        new(u.Id, u.Username, u.AvatarUrl, u.TradeCount, u.Rating, u.CreatedAt);
    private static CardDto MapCard(PokemonCard c) => new(
        c.Id, c.Name, c.Set, c.Rarity, c.Type, c.Condition, c.ImageUrl,
        c.EstimatedValue, c.IsAvailableForTrade, c.Description, c.ListedAt, MapUser(c.Owner));
    private static TradeOfferDto MapTrade(TradeOffer t) => new(
        t.Id, MapUser(t.Sender), MapUser(t.Receiver),
        t.OfferedCards.Select(MapCard).ToList(), t.RequestedCards.Select(MapCard).ToList(),
        t.Status.ToString(), t.Message, t.CreatedAt, t.RespondedAt);
}
