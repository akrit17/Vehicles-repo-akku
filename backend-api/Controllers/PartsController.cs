using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;
using VehiclePartsAPI.Models;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PartsController(AppDbContext db) : ControllerBase
{
    // GET api/parts — all roles; supports search & filter
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] bool? lowStock,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = db.VehicleParts
            .Include(p => p.Vendor)
            .Where(p => p.IsActive)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(p => p.Name.ToLower().Contains(search.ToLower())
                || (p.PartNumber != null && p.PartNumber.ToLower().Contains(search.ToLower())));

        if (!string.IsNullOrWhiteSpace(category))
            query = query.Where(p => p.Category == category);

        if (lowStock == true)
            query = query.Where(p => p.StockQuantity < 10);

        var total = await query.CountAsync();
        var parts = await query
            .OrderBy(p => p.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PartResponse(p.Id, p.Name, p.Description, p.Category, p.PartNumber,
                p.Price, p.StockQuantity, p.VendorId, p.Vendor != null ? p.Vendor.Name : null,
                p.IsActive, p.LowStockAlertSent, p.CreatedAt))
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = parts });
    }

    // GET api/parts/:id
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var p = await db.VehicleParts.Include(p => p.Vendor).FirstOrDefaultAsync(p => p.Id == id && p.IsActive);
        if (p == null) return NotFound();
        return Ok(new PartResponse(p.Id, p.Name, p.Description, p.Category, p.PartNumber,
            p.Price, p.StockQuantity, p.VendorId, p.Vendor?.Name, p.IsActive, p.LowStockAlertSent, p.CreatedAt));
    }

    // GET api/parts/categories
    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var cats = await db.VehicleParts
            .Where(p => p.IsActive && p.Category != null)
            .Select(p => p.Category!)
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync();
        return Ok(cats);
    }

    // POST api/parts — Admin only
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] UpsertPartDto req)
    {
        var part = new VehiclePart
        {
            Name = req.Name,
            Description = req.Description,
            Category = req.Category,
            PartNumber = req.PartNumber,
            Price = req.Price,
            StockQuantity = req.StockQuantity,
            VendorId = req.VendorId
        };
        db.VehicleParts.Add(part);
        await db.SaveChangesAsync();

        await db.Entry(part).Reference(p => p.Vendor).LoadAsync();
        return CreatedAtAction(nameof(GetById), new { id = part.Id },
            new PartResponse(part.Id, part.Name, part.Description, part.Category, part.PartNumber,
                part.Price, part.StockQuantity, part.VendorId, part.Vendor?.Name,
                part.IsActive, part.LowStockAlertSent, part.CreatedAt));
    }

    // PUT api/parts/:id — Admin only
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, [FromBody] UpsertPartDto req)
    {
        var part = await db.VehicleParts.FindAsync(id);
        if (part == null || !part.IsActive) return NotFound();

        part.Name = req.Name;
        part.Description = req.Description;
        part.Category = req.Category;
        part.PartNumber = req.PartNumber;
        part.Price = req.Price;
        part.StockQuantity = req.StockQuantity;
        part.VendorId = req.VendorId;

        // Reset alert if stock is replenished
        if (req.StockQuantity >= 10) part.LowStockAlertSent = false;

        await db.SaveChangesAsync();
        return Ok(new { message = "Part updated." });
    }

    // DELETE api/parts/:id — Admin only (soft delete)
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var part = await db.VehicleParts.FindAsync(id);
        if (part == null || !part.IsActive) return NotFound();

        part.IsActive = false;
        await db.SaveChangesAsync();
        return Ok(new { message = "Part deleted." });
    }
}
