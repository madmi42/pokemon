using Microsoft.EntityFrameworkCore;
using PokemonTradePortal.Models;

namespace PokemonTradePortal.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<PokemonCard> Cards => Set<PokemonCard>();
    public DbSet<TradeOffer> TradeOffers => Set<TradeOffer>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<TradeOffer>()
            .HasMany(t => t.OfferedCards).WithMany()
            .UsingEntity(j => j.ToTable("TradeOfferedCards"));

        modelBuilder.Entity<TradeOffer>()
            .HasMany(t => t.RequestedCards).WithMany()
            .UsingEntity(j => j.ToTable("TradeRequestedCards"));

        modelBuilder.Entity<TradeOffer>()
            .HasOne(t => t.Sender).WithMany(u => u.SentOffers)
            .HasForeignKey(t => t.SenderId).OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<TradeOffer>()
            .HasOne(t => t.Receiver).WithMany(u => u.ReceivedOffers)
            .HasForeignKey(t => t.ReceiverId).OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<User>().HasData(
            new User { Id=1, Username="AshKetchum", Email="ash@pokemon.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("password"),
                AvatarUrl="https://api.dicebear.com/7.x/pixel-art/svg?seed=ash", TradeCount=47, Rating=4.9 },
            new User { Id=2, Username="MistyWater", Email="misty@pokemon.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("password"),
                AvatarUrl="https://api.dicebear.com/7.x/pixel-art/svg?seed=misty", TradeCount=23, Rating=4.7 },
            new User { Id=3, Username="BrockRock", Email="brock@pokemon.com",
                PasswordHash=BCrypt.Net.BCrypt.HashPassword("password"),
                AvatarUrl="https://api.dicebear.com/7.x/pixel-art/svg?seed=brock", TradeCount=31, Rating=4.8 }
        );

        modelBuilder.Entity<PokemonCard>().HasData(
            new PokemonCard { Id=1, Name="Charizard", Set="Base Set", Rarity="Holo Rare", Type="Fire",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/base1/4_hires.png",
                EstimatedValue=450, Description="The original Charizard holo.", OwnerId=1 },
            new PokemonCard { Id=2, Name="Blastoise", Set="Base Set", Rarity="Holo Rare", Type="Water",
                Condition="Lightly Played", ImageUrl="https://images.pokemontcg.io/base1/2_hires.png",
                EstimatedValue=180, Description="Classic Blastoise from Base Set.", OwnerId=1 },
            new PokemonCard { Id=3, Name="Mewtwo", Set="Base Set", Rarity="Holo Rare", Type="Psychic",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/base1/10_hires.png",
                EstimatedValue=95, Description="The legendary psychic Pokemon.", OwnerId=2 },
            new PokemonCard { Id=4, Name="Pikachu", Set="Jungle", Rarity="Common", Type="Lightning",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/jungle/60_hires.png",
                EstimatedValue=12, Description="Jungle set Pikachu.", OwnerId=2 },
            new PokemonCard { Id=5, Name="Gyarados", Set="Base Set", Rarity="Holo Rare", Type="Water",
                Condition="Moderately Played", ImageUrl="https://images.pokemontcg.io/base1/6_hires.png",
                EstimatedValue=75, Description="The sea monster Pokemon.", OwnerId=3 },
            new PokemonCard { Id=6, Name="Venusaur", Set="Base Set", Rarity="Holo Rare", Type="Grass",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/base1/15_hires.png",
                EstimatedValue=130, Description="Final evolution of Bulbasaur.", OwnerId=3 },
            new PokemonCard { Id=7, Name="Alakazam", Set="Base Set", Rarity="Holo Rare", Type="Psychic",
                Condition="Lightly Played", ImageUrl="https://images.pokemontcg.io/base1/1_hires.png",
                EstimatedValue=60, Description="Spoon-bending psychic powerhouse.", OwnerId=1 },
            new PokemonCard { Id=8, Name="Gengar", Set="Fossil", Rarity="Holo Rare", Type="Psychic",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/fossil/5_hires.png",
                EstimatedValue=85, Description="The shadow Pokemon from Fossil.", OwnerId=1 },
            new PokemonCard { Id=9, Name="Zapdos", Set="Fossil", Rarity="Holo Rare", Type="Lightning",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/fossil/15_hires.png",
                EstimatedValue=70, Description="The electric legendary bird.", OwnerId=2 },
            new PokemonCard { Id=10, Name="Moltres", Set="Fossil", Rarity="Holo Rare", Type="Fire",
                Condition="Lightly Played", ImageUrl="https://images.pokemontcg.io/fossil/12_hires.png",
                EstimatedValue=65, Description="The fire legendary bird.", OwnerId=3 },
            new PokemonCard { Id=11, Name="Articuno", Set="Fossil", Rarity="Holo Rare", Type="Water",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/fossil/17_hires.png",
                EstimatedValue=68, Description="The ice legendary bird.", OwnerId=1 },
            new PokemonCard { Id=12, Name="Machamp", Set="Base Set", Rarity="Holo Rare", Type="Fighting",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/base1/8_hires.png",
                EstimatedValue=40, Description="1st Edition Machamp, common in starter decks.", OwnerId=2 },
            new PokemonCard { Id=13, Name="Ninetales", Set="Base Set", Rarity="Holo Rare", Type="Fire",
                Condition="Moderately Played", ImageUrl="https://images.pokemontcg.io/base1/12_hires.png",
                EstimatedValue=55, Description="The nine-tailed fox Pokemon.", OwnerId=3 },
            new PokemonCard { Id=14, Name="Scyther", Set="Jungle", Rarity="Holo Rare", Type="Grass",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/jungle/10_hires.png",
                EstimatedValue=45, Description="The mantis Pokemon from Jungle set.", OwnerId=1 },
            new PokemonCard { Id=15, Name="Snorlax", Set="Jungle", Rarity="Holo Rare", Type="Colorless",
                Condition="Lightly Played", ImageUrl="https://images.pokemontcg.io/jungle/11_hires.png",
                EstimatedValue=50, Description="The sleeping giant of the Jungle set.", OwnerId=2 },
            new PokemonCard { Id=16, Name="Clefable", Set="Jungle", Rarity="Holo Rare", Type="Colorless",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/jungle/1_hires.png",
                EstimatedValue=35, Description="Fairy-like Clefable from Jungle.", OwnerId=3 },
            new PokemonCard { Id=17, Name="Wigglytuff", Set="Jungle", Rarity="Holo Rare", Type="Colorless",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/jungle/16_hires.png",
                EstimatedValue=30, Description="The balloon Pokemon from Jungle.", OwnerId=1 },
            new PokemonCard { Id=18, Name="Hitmonlee", Set="Fossil", Rarity="Holo Rare", Type="Fighting",
                Condition="Lightly Played", ImageUrl="https://images.pokemontcg.io/fossil/7_hires.png",
                EstimatedValue=38, Description="The kicking master from Fossil set.", OwnerId=2 },
            new PokemonCard { Id=19, Name="Lapras", Set="Fossil", Rarity="Holo Rare", Type="Water",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/fossil/10_hires.png",
                EstimatedValue=42, Description="The transport Pokemon from Fossil.", OwnerId=3 },
            new PokemonCard { Id=20, Name="Raichu", Set="Base Set", Rarity="Holo Rare", Type="Lightning",
                Condition="Heavily Played", ImageUrl="https://images.pokemontcg.io/base1/14_hires.png",
                EstimatedValue=55, Description="Pikachu's powerful evolution.", OwnerId=1 },
            new PokemonCard { Id=21, Name="Charizard ex", Set="Obsidian Flames", Rarity="Double Rare", Type="Fire",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/sv3/215_hires.png",
                EstimatedValue=35, Description="The black Charizard ex from Obsidian Flames.", OwnerId=1 },
            new PokemonCard { Id=22, Name="Charizard ex", Set="Obsidian Flames", Rarity="Special Illustration Rare", Type="Fire",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/sv3/234_hires.png",
                EstimatedValue=180, Description="Special Illustration Rare Charizard ex — stunning full art.", OwnerId=2 },
            new PokemonCard { Id=23, Name="Charizard ex", Set="151", Rarity="Double Rare", Type="Fire",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/sv3pt5/183_hires.png",
                EstimatedValue=25, Description="Charizard ex from the beloved 151 set.", OwnerId=3 },
            new PokemonCard { Id=24, Name="Charizard ex", Set="151", Rarity="Special Illustration Rare", Type="Fire",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/sv3pt5/205_hires.png",
                EstimatedValue=120, Description="Full art Special Illustration Rare from 151.", OwnerId=1 },
            new PokemonCard { Id=25, Name="Charizard ex", Set="Paldean Fates", Rarity="Shiny Ultra Rare", Type="Fire",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/sv4pt5/234_hires.png",
                EstimatedValue=90, Description="Shiny black Charizard ex from Paldean Fates.", OwnerId=2 },
            new PokemonCard { Id=26, Name="Charizard ex", Set="EX FireRed & LeafGreen", Rarity="Ultra Rare", Type="Fire",
                Condition="Lightly Played", ImageUrl="https://images.pokemontcg.io/ex6/105_hires.png",
                EstimatedValue=200, Description="The classic Charizard ex from the EX era.", OwnerId=3 },
            new PokemonCard { Id=27, Name="Charizard ex", Set="Scarlet & Violet Promo", Rarity="Promo", Type="Fire",
                Condition="Near Mint", ImageUrl="https://images.pokemontcg.io/svp/79_hires.png",
                EstimatedValue=15, Description="Promo Charizard ex from Scarlet & Violet era.", OwnerId=1 }
        );
    }
}
