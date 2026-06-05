using System.ComponentModel.DataAnnotations;

namespace PokemonTradePortal.DTOs;

public record RegisterRequest(
    [Required][MinLength(3)][MaxLength(50)] string Username,
    [Required][EmailAddress][MaxLength(200)] string Email,
    [Required][MinLength(8)][MaxLength(100)] string Password);

public record LoginRequest(
    [Required][EmailAddress][MaxLength(200)] string Email,
    [Required][MaxLength(100)] string Password);

public record AuthResponse(string Token, UserDto User);

public record PublicUserDto(int Id, string Username, string AvatarUrl,
    int TradeCount, double Rating, DateTime CreatedAt);

public record UserDto(int Id, string Username, string Email, string AvatarUrl,
    int TradeCount, double Rating, DateTime CreatedAt);

public record CardDto(int Id, string Name, string Set, string Rarity, string Type,
    string Condition, string ImageUrl, decimal EstimatedValue,
    bool IsAvailableForTrade, string Description, DateTime ListedAt, PublicUserDto Owner);

public record CreateCardRequest(
    [Required][MaxLength(100)] string Name,
    [Required][MaxLength(100)] string Set,
    [Required][MaxLength(50)] string Rarity,
    [Required][MaxLength(50)] string Type,
    [Required][MaxLength(50)] string Condition,
    [Required][Url][MaxLength(500)] string ImageUrl,
    [Required][Range(0.01, 1_000_000)] decimal EstimatedValue,
    [MaxLength(1000)] string Description);

public record UpdateCardRequest(
    [MaxLength(100)] string? Name,
    [MaxLength(100)] string? Set,
    [MaxLength(50)] string? Rarity,
    [MaxLength(50)] string? Type,
    [MaxLength(50)] string? Condition,
    [Url][MaxLength(500)] string? ImageUrl,
    [Range(0.01, 1_000_000)] decimal? EstimatedValue,
    [MaxLength(1000)] string? Description,
    bool? IsAvailableForTrade);

public record TradeOfferDto(int Id, PublicUserDto Sender, PublicUserDto Receiver,
    List<CardDto> OfferedCards, List<CardDto> RequestedCards,
    string Status, string Message, DateTime CreatedAt, DateTime? RespondedAt);

public record CreateTradeOfferRequest(
    [Required] int ReceiverId,
    [Required] List<int> OfferedCardIds,
    [Required] List<int> RequestedCardIds,
    [MaxLength(500)] string Message);

public record TradeResponseRequest(bool Accept);

public record CardSearchParams(string? Name, string? Set, string? Rarity, string? Type,
    string? Condition, decimal? MinValue, decimal? MaxValue,
    int Page = 1, int PageSize = 20);

public record PagedResult<T>(List<T> Items, int TotalCount, int Page, int PageSize, int TotalPages);
