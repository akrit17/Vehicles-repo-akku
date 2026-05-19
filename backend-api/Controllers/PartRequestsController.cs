using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;
using VehiclePartsAPI.Models;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/part-requests")]
[Authorize]
public class PartRequestsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        var query = db.PartRequests.Include(pr => pr.Customer).ThenInclude(cp => cp.User).AsQueryable();

        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null) return Forbid();
            query = query.Where(pr => pr.CustomerProfileId == int.Parse(profileIdClaim));
        }

        var results = await query.OrderByDescending(pr => pr.CreatedAt)
            .Select(pr => new PartRequestResponse(pr.Id, pr.CustomerProfileId, pr.Customer.User.Name,
                pr.PartName, pr.Description, pr.VehicleInfo, pr.Status, pr.AdminResponse, pr.CreatedAt))
            .ToListAsync();

        return Ok(results);
    }

    [HttpPost]
    [Authorize(Roles = "Customer")]
    public async Task<IActionResult> Create([FromBody] CreatePartRequestDto req)
    {
        var profileIdClaim = User.FindFirstValue("CustomerProfileId");
        if (profileIdClaim == null) return Forbid();

        var profile = await db.CustomerProfiles.Include(cp => cp.User)
            .FirstOrDefaultAsync(cp => cp.Id == int.Parse(profileIdClaim));
        if (profile == null) return NotFound();

        var partRequest = new PartRequest
        {
            CustomerProfileId = profile.Id,
            PartName = req.PartName,
            Description = req.Description,
            VehicleInfo = req.VehicleInfo
        };
        db.PartRequests.Add(partRequest);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { },
            new PartRequestResponse(partRequest.Id, profile.Id, profile.User.Name,
                partRequest.PartName, partRequest.Description, partRequest.VehicleInfo,
                partRequest.Status, partRequest.AdminResponse, partRequest.CreatedAt));
    }

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdatePartRequestStatusDto req)
    {
        var partRequest = await db.PartRequests.FindAsync(id);
        if (partRequest == null) return NotFound();

        partRequest.Status = req.Status;
        partRequest.AdminResponse = req.AdminResponse;
        await db.SaveChangesAsync();
        return Ok(new { message = "Status updated." });
    }
}
