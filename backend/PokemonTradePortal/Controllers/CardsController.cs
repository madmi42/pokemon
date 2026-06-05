using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PokemonTradePortal.Data;
using PokemonTradePortal.DTOs;
using PokemonTradePortal.Models;
using System.Security.Claims;

namespace PokemonTradePortal.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CardsController : ControllerBase
{
    private readonly AppDbContext _db;
    public CardsController(AppDbContext db) => _db = db;

    private int? CurrentUserId =>
        User.Identity?.IsAuthenticated == true
            ? int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!) : null;

    [HttpGet]
    public async Task<ActionResult<PagedResult<CardDto>>> GetCards([FromQuery] CardSearchParams p)
    {
        var query = _db.Cards.Include(c => c.Owner).Where(c => c.IsAvailableForTrade);
        if (!string.IsNullOrWhiteSpace(p.Name)) query = query.Where(c => c.Name.ToLower().Contains(p.Name.ToLower()));
        if (!string.IsNullOrWhiteSpace(p.Set)) query = query.Where(c => c.Set.ToLower().Contains(p.Set.ToLower()));
        if (!string.IsNullOrWhiteSpace(p.Rarity)) query = query.Where(c => c.Rarity == p.Rarity);
        if (!string.IsNullOrWhiteSpace(p.Type)) query = query.Where(c => c.Type == p.Type);
        if (!string.IsNullOrWhiteSpace(p.Condition)) query = query.Where(c => c.Condition == p.Condition);
        if (p.MinValue.HasValue) query = query.Where(c => c.EstimatedValue >= p.MinValue.Value);
        if (p.MaxValue.HasValue) query = query.Where(c => c.EstimatedValue <= p.MaxValue.Value);

        var safePageSize = Math.Clamp(p.PageSize, 1, 100);
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(c => c.ListedAt)
            .Skip((p.Page - 1) * safePageSize).Take(safePageSize).ToListAsync();

        return Ok(new PagedResult<CardDto>(items.Select(MapCard).ToList(), total, p.Page, safePageSize,
            (int)Math.Ceiling((double)total / safePageSize)));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<CardDto>> GetCard(int id)
    {
        var card = await _db.Cards.Include(c => c.Owner).FirstOrDefaultAsync(c => c.Id == id);
        return card == null ? NotFound() : Ok(MapCard(card));
    }

    [HttpGet("user/{userId}")]
    public async Task<ActionResult<List<CardDto>>> GetUserCards(int userId)
    {
        var query = _db.Cards.Include(c => c.Owner).Where(c => c.OwnerId == userId);
        if (CurrentUserId != userId)
            query = query.Where(c => c.IsAvailableForTrade);
        var cards = await query.OrderByDescending(c => c.ListedAt).ToListAsync();
        return Ok(cards.Select(MapCard).ToList());
    }

    [HttpPost, Authorize]
    public async Task<ActionResult<CardDto>> CreateCard([FromBody] CreateCardRequest req)
    {
        var card = new PokemonCard
        {
            Name = req.Name, Set = req.Set, Rarity = req.Rarity, Type = req.Type,
            Condition = req.Condition, ImageUrl = req.ImageUrl,
            EstimatedValue = req.EstimatedValue, Description = req.Description,
            OwnerId = CurrentUserId!.Value
        };
        _db.Cards.Add(card);
        await _db.SaveChangesAsync();
        await _db.Entry(card).Reference(c => c.Owner).LoadAsync();
        return CreatedAtAction(nameof(GetCard), new { id = card.Id }, MapCard(card));
    }

    [HttpPut("{id}"), Authorize]
    public async Task<ActionResult<CardDto>> UpdateCard(int id, [FromBody] UpdateCardRequest req)
    {
        var card = await _db.Cards.Include(c => c.Owner).FirstOrDefaultAsync(c => c.Id == id);
        if (card == null) return NotFound();
        if (card.OwnerId != CurrentUserId) return Forbid();
        if (req.Name != null) card.Name = req.Name;
        if (req.Set != null) card.Set = req.Set;
        if (req.Rarity != null) card.Rarity = req.Rarity;
        if (req.Type != null) card.Type = req.Type;
        if (req.Condition != null) card.Condition = req.Condition;
        if (req.ImageUrl != null) card.ImageUrl = req.ImageUrl;
        if (req.EstimatedValue.HasValue) card.EstimatedValue = req.EstimatedValue.Value;
        if (req.Description != null) card.Description = req.Description;
        if (req.IsAvailableForTrade.HasValue) card.IsAvailableForTrade = req.IsAvailableForTrade.Value;
        await _db.SaveChangesAsync();
        return Ok(MapCard(card));
    }

    [HttpDelete("{id}"), Authorize]
    public async Task<IActionResult> DeleteCard(int id)
    {
        var card = await _db.Cards.FindAsync(id);
        if (card == null) return NotFound();
        if (card.OwnerId != CurrentUserId) return Forbid();
        _db.Cards.Remove(card);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static PublicUserDto MapUser(User u) =>
        new(u.Id, u.Username, u.AvatarUrl, u.TradeCount, u.Rating, u.CreatedAt);
    private static CardDto MapCard(PokemonCard c) => new(
        c.Id, c.Name, c.Set, c.Rarity, c.Type, c.Condition, c.ImageUrl,
        c.EstimatedValue, c.IsAvailableForTrade, c.Description, c.ListedAt, MapUser(c.Owner));
}
