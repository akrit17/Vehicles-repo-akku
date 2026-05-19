using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;
using VehiclePartsAPI.Models;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class VendorsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search)
    {
        var query = db.Vendors.Include(v => v.Parts).Where(v => v.IsActive).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(v => v.Name.ToLower().Contains(search.ToLower())
                || (v.Email != null && v.Email.ToLower().Contains(search.ToLower())));

        var vendors = await query
            .OrderBy(v => v.Name)
            .Select(v => new VendorResponse(v.Id, v.Name, v.Email, v.Phone, v.Address,
                v.ContactPerson, v.IsActive, v.Parts.Count(p => p.IsActive), v.CreatedAt))
            .ToListAsync();

        return Ok(vendors);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var v = await db.Vendors.Include(v => v.Parts).FirstOrDefaultAsync(v => v.Id == id && v.IsActive);
        if (v == null) return NotFound();
        return Ok(new VendorResponse(v.Id, v.Name, v.Email, v.Phone, v.Address,
            v.ContactPerson, v.IsActive, v.Parts.Count(p => p.IsActive), v.CreatedAt));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] VendorRequest req)
    {
        if (await db.Vendors.AnyAsync(v => v.Name == req.Name && v.IsActive))
            return Conflict(new { message = "Vendor with this name already exists." });

        var vendor = new Vendor
        {
            Name = req.Name,
            Email = req.Email,
            Phone = req.Phone,
            Address = req.Address,
            ContactPerson = req.ContactPerson
        };
        db.Vendors.Add(vendor);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = vendor.Id },
            new VendorResponse(vendor.Id, vendor.Name, vendor.Email, vendor.Phone,
                vendor.Address, vendor.ContactPerson, vendor.IsActive, 0, vendor.CreatedAt));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] VendorRequest req)
    {
        var vendor = await db.Vendors.FindAsync(id);
        if (vendor == null || !vendor.IsActive) return NotFound();

        vendor.Name = req.Name;
        vendor.Email = req.Email;
        vendor.Phone = req.Phone;
        vendor.Address = req.Address;
        vendor.ContactPerson = req.ContactPerson;

        await db.SaveChangesAsync();
        return Ok(new { message = "Vendor updated." });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var vendor = await db.Vendors.FindAsync(id);
        if (vendor == null || !vendor.IsActive) return NotFound();

        vendor.IsActive = false;
        await db.SaveChangesAsync();
        return Ok(new { message = "Vendor deleted." });
    }
}
