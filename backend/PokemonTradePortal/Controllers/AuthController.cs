using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using PokemonTradePortal.Data;
using PokemonTradePortal.DTOs;
using PokemonTradePortal.Models;
using PokemonTradePortal.Services;

namespace PokemonTradePortal.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IAuthService _auth;
    private readonly ILogger<AuthController> _logger;

    public AuthController(AppDbContext db, IAuthService auth, ILogger<AuthController> logger)
    {
        _db = db; _auth = auth; _logger = logger;
    }

    [HttpPost("register")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponse>> Register([FromBody] RegisterRequest req)
    {
        if (await _db.Users.AnyAsync(u => u.Email == req.Email))
            return BadRequest(new { message = "Email already in use." });
        if (await _db.Users.AnyAsync(u => u.Username == req.Username))
            return BadRequest(new { message = "Username already taken." });

        var user = new User
        {
            Username = req.Username, Email = req.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            AvatarUrl = $"https://api.dicebear.com/7.x/pixel-art/svg?seed={Uri.EscapeDataString(req.Username)}"
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        _logger.LogInformation("New user registered: {Username}", req.Username);
        return Ok(new AuthResponse(_auth.GenerateToken(user), MapUser(user)));
    }

    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] LoginRequest req)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == req.Email);
        if (user == null || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
        {
            _logger.LogWarning("Failed login attempt for email: {Email}", req.Email);
            return Unauthorized(new { message = "Invalid credentials." });
        }
        return Ok(new AuthResponse(_auth.GenerateToken(user), MapUser(user)));
    }

    private static UserDto MapUser(User u) =>
        new(u.Id, u.Username, u.Email, u.AvatarUrl, u.TradeCount, u.Rating, u.CreatedAt);
}
