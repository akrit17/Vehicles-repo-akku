using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;
using VehiclePartsAPI.Models;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReviewsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll()
    {
        var results = await db.ServiceReviews
            .Include(r => r.Customer).ThenInclude(cp => cp.User)
            .Where(r => r.IsPublic)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReviewResponse(r.Id, r.CustomerProfileId, r.Customer.User.Name,
                r.Rating, r.Comment, r.ServiceType, r.IsPublic, r.CreatedAt))
            .ToListAsync();

        return Ok(results);
    }

    [HttpPost]
    [Authorize(Roles = "Customer")]
    public async Task<IActionResult> Create([FromBody] CreateReviewRequest req)
    {
        if (req.Rating < 1 || req.Rating > 5)
            return BadRequest(new { message = "Rating must be between 1 and 5." });

        var profileIdClaim = User.FindFirstValue("CustomerProfileId");
        if (profileIdClaim == null) return Forbid();

        var profile = await db.CustomerProfiles.Include(cp => cp.User)
            .FirstOrDefaultAsync(cp => cp.Id == int.Parse(profileIdClaim));
        if (profile == null) return NotFound();

        var review = new ServiceReview
        {
            CustomerProfileId = profile.Id,
            Rating = req.Rating,
            Comment = req.Comment,
            ServiceType = req.ServiceType
        };
        db.ServiceReviews.Add(review);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { },
            new ReviewResponse(review.Id, profile.Id, profile.User.Name,
                review.Rating, review.Comment, review.ServiceType, review.IsPublic, review.CreatedAt));
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var review = await db.ServiceReviews.FindAsync(id);
        if (review == null) return NotFound();
        db.ServiceReviews.Remove(review);
        await db.SaveChangesAsync();
        return Ok(new { message = "Review deleted." });
    }
}
