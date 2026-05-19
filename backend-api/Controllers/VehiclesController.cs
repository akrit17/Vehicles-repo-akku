using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;
using VehiclePartsAPI.Models;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/customers/{customerId:int}/vehicles")]
[Authorize]
public class VehiclesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll(int customerId)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != customerId) return Forbid();
        }

        var vehicles = await db.Vehicles
            .Where(v => v.CustomerProfileId == customerId)
            .Select(v => new VehicleResponse(v.Id, v.Make, v.Model, v.Year, v.VehicleNumber,
                v.VehicleType, v.Color, v.EngineType, v.CreatedAt))
            .ToListAsync();

        return Ok(vehicles);
    }

    [HttpPost]
    public async Task<IActionResult> Add(int customerId, [FromBody] VehicleRequest req)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != customerId) return Forbid();
        }

        var profile = await db.CustomerProfiles.FindAsync(customerId);
        if (profile == null) return NotFound();

        var vehicle = new Vehicle
        {
            CustomerProfileId = customerId,
            Make = req.Make,
            Model = req.Model,
            Year = req.Year,
            VehicleNumber = req.VehicleNumber,
            VehicleType = req.VehicleType,
            Color = req.Color,
            EngineType = req.EngineType
        };
        db.Vehicles.Add(vehicle);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { customerId },
            new VehicleResponse(vehicle.Id, vehicle.Make, vehicle.Model, vehicle.Year,
                vehicle.VehicleNumber, vehicle.VehicleType, vehicle.Color, vehicle.EngineType, vehicle.CreatedAt));
    }

    [HttpPut("{vehicleId:int}")]
    public async Task<IActionResult> Update(int customerId, int vehicleId, [FromBody] VehicleRequest req)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != customerId) return Forbid();
        }

        var vehicle = await db.Vehicles.FirstOrDefaultAsync(v => v.Id == vehicleId && v.CustomerProfileId == customerId);
        if (vehicle == null) return NotFound();

        vehicle.Make = req.Make;
        vehicle.Model = req.Model;
        vehicle.Year = req.Year;
        vehicle.VehicleNumber = req.VehicleNumber;
        vehicle.VehicleType = req.VehicleType;
        vehicle.Color = req.Color;
        vehicle.EngineType = req.EngineType;

        await db.SaveChangesAsync();
        return Ok(new { message = "Vehicle updated." });
    }

    [HttpDelete("{vehicleId:int}")]
    public async Task<IActionResult> Delete(int customerId, int vehicleId)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != customerId) return Forbid();
        }

        var vehicle = await db.Vehicles.FirstOrDefaultAsync(v => v.Id == vehicleId && v.CustomerProfileId == customerId);
        if (vehicle == null) return NotFound();

        db.Vehicles.Remove(vehicle);
        await db.SaveChangesAsync();
        return Ok(new { message = "Vehicle removed." });
    }
}
