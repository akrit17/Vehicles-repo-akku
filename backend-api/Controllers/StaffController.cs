using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;
using VehiclePartsAPI.Models;
using VehiclePartsAPI.Services;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class StaffController(AppDbContext db, AuthService authService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var staff = await db.Users
            .Where(u => (u.Role == "Staff" || u.Role == "Admin") && u.IsActive)
            .OrderBy(u => u.Name)
            .Select(u => new { u.Id, u.Name, u.Email, u.Phone, u.Role, u.IsActive, u.CreatedAt })
            .ToListAsync();

        return Ok(staff);
    }

    [HttpPost]
    public async Task<IActionResult> Register([FromBody] StaffRegisterRequest req)
    {
        if (req.Role != "Staff" && req.Role != "Admin")
            return BadRequest(new { message = "Role must be Staff or Admin." });

        if (await db.Users.AnyAsync(u => u.Email == req.Email))
            return Conflict(new { message = "Email already registered." });

        var user = new User
        {
            Name = req.Name,
            Email = req.Email,
            PasswordHash = authService.HashPassword(req.Password),
            Phone = req.Phone,
            Role = req.Role
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { id = user.Id },
            new { user.Id, user.Name, user.Email, user.Phone, user.Role, user.CreatedAt });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] StaffRegisterRequest req)
    {
        var user = await db.Users.FindAsync(id);
        if (user == null || !user.IsActive || (user.Role != "Staff" && user.Role != "Admin"))
            return NotFound();

        user.Name = req.Name;
        user.Phone = req.Phone;
        if (req.Role == "Staff" || req.Role == "Admin") user.Role = req.Role;
        if (!string.IsNullOrWhiteSpace(req.Password))
            user.PasswordHash = authService.HashPassword(req.Password);

        await db.SaveChangesAsync();
        return Ok(new { message = "Staff updated." });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await db.Users.FindAsync(id);
        if (user == null || !user.IsActive || (user.Role != "Staff" && user.Role != "Admin"))
            return NotFound();

        user.IsActive = false;
        await db.SaveChangesAsync();
        return Ok(new { message = "Staff deactivated." });
    }
}
