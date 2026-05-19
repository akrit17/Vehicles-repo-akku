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
[Authorize]
public class AppointmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        var query = db.Appointments
            .Include(a => a.Customer).ThenInclude(cp => cp.User)
            .AsQueryable();

        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null) return Forbid();
            var profileId = int.Parse(profileIdClaim);
            query = query.Where(a => a.CustomerProfileId == profileId);
        }

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(a => a.Status == status);

        var results = await query
            .OrderByDescending(a => a.AppointmentDate)
            .Select(a => new AppointmentResponse(a.Id, a.CustomerProfileId, a.Customer.User.Name,
                a.Customer.User.Email, a.ServiceType, a.AppointmentDate, a.Status, a.Notes, a.CreatedAt))
            .ToListAsync();

        return Ok(results);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateAppointmentRequest req)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        int customerProfileId;

        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null) return Forbid();
            customerProfileId = int.Parse(profileIdClaim);
        }
        else
        {
            return BadRequest(new { message = "Only customers can book appointments." });
        }

        var profile = await db.CustomerProfiles.Include(cp => cp.User)
            .FirstOrDefaultAsync(cp => cp.Id == customerProfileId);
        if (profile == null) return NotFound();

        var appointment = new Appointment
        {
            CustomerProfileId = customerProfileId,
            ServiceType = req.ServiceType,
            AppointmentDate = req.AppointmentDate.ToUniversalTime(),
            Notes = req.Notes
        };
        db.Appointments.Add(appointment);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetAll), new { },
            new AppointmentResponse(appointment.Id, customerProfileId, profile.User.Name,
                profile.User.Email, appointment.ServiceType, appointment.AppointmentDate,
                appointment.Status, appointment.Notes, appointment.CreatedAt));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateAppointmentRequest req)
    {
        var appointment = await db.Appointments.FindAsync(id);
        if (appointment == null) return NotFound();

        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != appointment.CustomerProfileId) return Forbid();
            // Customers can only cancel their own appointments
            if (req.Status != null && req.Status != "Cancelled") return Forbid();
        }

        if (req.ServiceType != null) appointment.ServiceType = req.ServiceType;
        if (req.AppointmentDate.HasValue) appointment.AppointmentDate = req.AppointmentDate.Value.ToUniversalTime();
        if (req.Status != null) appointment.Status = req.Status;
        if (req.Notes != null) appointment.Notes = req.Notes;

        await db.SaveChangesAsync();
        return Ok(new { message = "Appointment updated." });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var appointment = await db.Appointments.FindAsync(id);
        if (appointment == null) return NotFound();

        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != appointment.CustomerProfileId) return Forbid();
        }

        db.Appointments.Remove(appointment);
        await db.SaveChangesAsync();
        return Ok(new { message = "Appointment cancelled." });
    }
}
