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
[Authorize]
public class CustomersController(AppDbContext db, AuthService authService) : ControllerBase
{
    private CustomerResponse ToResponse(CustomerProfile cp) =>
        new(cp.Id, cp.UserId, cp.User.Name, cp.User.Email, cp.User.Phone, cp.Address,
            cp.TotalSpent, cp.HasPendingCredit, cp.PendingCreditAmount, cp.CreditDueDate,
            cp.User.IsActive, cp.User.CreatedAt,
            cp.Vehicles.Select(v => new VehicleResponse(v.Id, v.Make, v.Model, v.Year,
                v.VehicleNumber, v.VehicleType, v.Color, v.EngineType, v.CreatedAt)).ToList());

    // GET api/customers — Staff/Admin: search by name, email, phone, ID, vehicle number
    [HttpGet]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? vehicleNumber,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        var query = db.CustomerProfiles
            .Include(cp => cp.User)
            .Include(cp => cp.Vehicles)
            .Where(cp => cp.User.IsActive)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(vehicleNumber))
        {
            query = query.Where(cp => cp.Vehicles.Any(v =>
                v.VehicleNumber.ToLower().Contains(vehicleNumber.ToLower())));
        }
        else if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(cp =>
                cp.User.Name.ToLower().Contains(search.ToLower()) ||
                cp.User.Email.ToLower().Contains(search.ToLower()) ||
                (cp.User.Phone != null && cp.User.Phone.Contains(search)) ||
                cp.Id.ToString() == search);
        }

        var total = await query.CountAsync();
        var customers = await query
            .OrderBy(cp => cp.User.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = customers.Select(ToResponse) });
    }

    // GET api/customers/:id
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != id) return Forbid();
        }

        var cp = await db.CustomerProfiles
            .Include(cp => cp.User)
            .Include(cp => cp.Vehicles)
            .FirstOrDefaultAsync(cp => cp.Id == id && cp.User.IsActive);

        if (cp == null) return NotFound();
        return Ok(ToResponse(cp));
    }

    // GET api/customers/:id/history
    [HttpGet("{id:int}/history")]
    public async Task<IActionResult> GetHistory(int id)
    {
        // Customer can only see their own history; staff/admin can see any
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != id)
                return Forbid();
        }

        var orders = await db.SaleOrders
            .Include(so => so.Items).ThenInclude(i => i.VehiclePart)
            .Where(so => so.CustomerProfileId == id)
            .OrderByDescending(so => so.CreatedAt)
            .Select(so => new SaleOrderResponse(so.Id, so.CustomerProfileId, so.Customer.User.Name,
                so.Customer.User.Email, so.Staff != null ? so.Staff.Name : null,
                so.SubTotal, so.DiscountPercent, so.DiscountAmount, so.TotalAmount,
                so.IsCredit, so.IsPaid, so.PaymentDueDate, so.Notes, so.Status, so.CreatedAt,
                so.Items.Select(i => new SaleItemResponse(i.Id, i.VehiclePartId, i.VehiclePart.Name,
                    i.VehiclePart.PartNumber, i.Quantity, i.UnitPrice, i.TotalPrice)).ToList()))
            .ToListAsync();

        var appointments = await db.Appointments
            .Where(a => a.CustomerProfileId == id)
            .OrderByDescending(a => a.AppointmentDate)
            .Select(a => new AppointmentResponse(a.Id, a.CustomerProfileId, a.Customer.User.Name,
                a.Customer.User.Email, a.ServiceType, a.AppointmentDate, a.Status, a.Notes, a.CreatedAt))
            .ToListAsync();

        return Ok(new { orders, appointments });
    }

    // POST api/customers — Staff registers a customer with vehicle details
    [HttpPost]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> RegisterCustomer([FromBody] CustomerRegisterRequest req)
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

        await db.Entry(profile).Reference(p => p.User).LoadAsync();
        await db.Entry(profile).Collection(p => p.Vehicles).LoadAsync();
        return CreatedAtAction(nameof(GetById), new { id = profile.Id }, ToResponse(profile));
    }

    // PUT api/customers/:id
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] CustomerUpdateRequest req)
    {
        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != id) return Forbid();
        }

        var cp = await db.CustomerProfiles.Include(cp => cp.User).FirstOrDefaultAsync(cp => cp.Id == id);
        if (cp == null) return NotFound();

        cp.User.Name = req.Name;
        cp.User.Phone = req.Phone;
        cp.Address = req.Address;
        await db.SaveChangesAsync();
        return Ok(new { message = "Customer updated." });
    }

    // GET api/customers/reports/top-spenders
    [HttpGet("reports/top-spenders")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> TopSpenders([FromQuery] int top = 10)
    {
        var result = await db.CustomerProfiles
            .Include(cp => cp.User)
            .Where(cp => cp.User.IsActive)
            .OrderByDescending(cp => cp.TotalSpent)
            .Take(top)
            .Select(cp => new TopSpenderResponse(cp.Id, cp.UserId, cp.User.Name, cp.User.Email,
                cp.User.Phone, cp.TotalSpent, cp.SaleOrders.Count))
            .ToListAsync();

        return Ok(result);
    }

    // GET api/customers/reports/regulars
    [HttpGet("reports/regulars")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Regulars([FromQuery] int minOrders = 3, [FromQuery] int top = 20)
    {
        var result = await db.CustomerProfiles
            .Include(cp => cp.User)
            .Include(cp => cp.SaleOrders)
            .Where(cp => cp.User.IsActive && cp.SaleOrders.Count >= minOrders)
            .OrderByDescending(cp => cp.SaleOrders.Count)
            .Take(top)
            .Select(cp => new RegularCustomerResponse(cp.Id, cp.UserId, cp.User.Name, cp.User.Email,
                cp.User.Phone, cp.SaleOrders.Count,
                cp.SaleOrders.Max(so => (DateTime?)so.CreatedAt)))
            .ToListAsync();

        return Ok(result);
    }

    // GET api/customers/reports/pending-credits
    [HttpGet("reports/pending-credits")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> PendingCredits()
    {
        var result = await db.CustomerProfiles
            .Include(cp => cp.User)
            .Where(cp => cp.User.IsActive && cp.HasPendingCredit && cp.PendingCreditAmount > 0)
            .OrderBy(cp => cp.CreditDueDate)
            .Select(cp => new PendingCreditResponse(cp.Id, cp.UserId, cp.User.Name, cp.User.Email,
                cp.User.Phone, cp.PendingCreditAmount, cp.CreditDueDate,
                cp.CreditDueDate.HasValue
                    ? Math.Max(0, (int)(DateTime.UtcNow - cp.CreditDueDate.Value).TotalDays)
                    : 0))
            .ToListAsync();

        return Ok(result);
    }
}
