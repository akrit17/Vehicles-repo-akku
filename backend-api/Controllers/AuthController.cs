using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;
using VehiclePartsAPI.Models;
using VehiclePartsAPI.Services;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(AppDbContext db, AuthService authService) : ControllerBase
{
    // POST api/auth/register — customer self-registration
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req)
    {
        if (await db.Users.AnyAsync(u => u.Email == req.Email))
            return Conflict(new { message = "Email already registered." });

        var user = new User
        {
            Name = req.Name,
            Email = req.Email,
            PasswordHash = authService.HashPassword(req.Password),
            Phone = req.Phone,
            Role = "Customer"
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();

        var profile = new CustomerProfile { UserId = user.Id, Address = req.Address };
        db.CustomerProfiles.Add(profile);
        await db.SaveChangesAsync();

        var token = authService.GenerateToken(user, profile.Id);
        return Ok(new AuthResponse(token, user.Id, user.Name, user.Email, user.Role, profile.Id));
    }

    // POST api/auth/login
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var user = await db.Users
            .Include(u => u.CustomerProfile)
            .FirstOrDefaultAsync(u => u.Email == req.Email && u.IsActive);

        if (user == null || !authService.VerifyPassword(req.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid credentials." });

        var token = authService.GenerateToken(user, user.CustomerProfile?.Id);
        return Ok(new AuthResponse(token, user.Id, user.Name, user.Email, user.Role, user.CustomerProfile?.Id));
    }

    // GET api/auth/me
    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await db.Users.Include(u => u.CustomerProfile).FirstOrDefaultAsync(u => u.Id == userId);
        if (user == null) return NotFound();
        return Ok(new AuthResponse("", user.Id, user.Name, user.Email, user.Role, user.CustomerProfile?.Id));
    }
}
