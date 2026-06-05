namespace PokemonTradePortal.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string AvatarUrl { get; set; } = string.Empty;
    public int TradeCount { get; set; } = 0;
    public double Rating { get; set; } = 5.0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<PokemonCard> Cards { get; set; } = new List<PokemonCard>();
    public ICollection<TradeOffer> SentOffers { get; set; } = new List<TradeOffer>();
    public ICollection<TradeOffer> ReceivedOffers { get; set; } = new List<TradeOffer>();
}

public class PokemonCard
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Set { get; set; } = string.Empty;
    public string Rarity { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public decimal EstimatedValue { get; set; }
    public bool IsAvailableForTrade { get; set; } = true;
    public string Description { get; set; } = string.Empty;
    public DateTime ListedAt { get; set; } = DateTime.UtcNow;

    public int OwnerId { get; set; }
    public User Owner { get; set; } = null!;
}

public class TradeOffer
{
    public int Id { get; set; }
    public int SenderId { get; set; }
    public User Sender { get; set; } = null!;
    public int ReceiverId { get; set; }
    public User Receiver { get; set; } = null!;
    public ICollection<PokemonCard> OfferedCards { get; set; } = new List<PokemonCard>();
    public ICollection<PokemonCard> RequestedCards { get; set; } = new List<PokemonCard>();
    public TradeStatus Status { get; set; } = TradeStatus.Pending;
    public string Message { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? RespondedAt { get; set; }
}

public enum TradeStatus { Pending, Accepted, Declined, Cancelled }
