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
public class SalesController(AppDbContext db, EmailService emailService) : ControllerBase
{
    private const decimal LoyaltyDiscountPercent = 10m;
    private const decimal LoyaltyThreshold = 5000m;

    [HttpGet]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> GetAll([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var total = await db.SaleOrders.CountAsync();
        var orders = await db.SaleOrders
            .Include(so => so.Customer).ThenInclude(cp => cp.User)
            .Include(so => so.Staff)
            .Include(so => so.Items).ThenInclude(i => i.VehiclePart)
            .OrderByDescending(so => so.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(so => MapToResponse(so))
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = orders });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var so = await db.SaleOrders
            .Include(so => so.Customer).ThenInclude(cp => cp.User)
            .Include(so => so.Staff)
            .Include(so => so.Items).ThenInclude(i => i.VehiclePart)
            .FirstOrDefaultAsync(so => so.Id == id);

        if (so == null) return NotFound();

        var role = User.FindFirstValue(ClaimTypes.Role);
        if (role == "Customer")
        {
            var profileIdClaim = User.FindFirstValue("CustomerProfileId");
            if (profileIdClaim == null || int.Parse(profileIdClaim) != so.CustomerProfileId) return Forbid();
        }

        return Ok(MapToResponse(so));
    }

    // POST api/sales — Staff/Admin creates a sale; applies 10% loyalty discount if subtotal > 5000
    [HttpPost]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> Create([FromBody] CreateSaleRequest req)
    {
        var customer = await db.CustomerProfiles
            .Include(cp => cp.User)
            .FirstOrDefaultAsync(cp => cp.Id == req.CustomerProfileId && cp.User.IsActive);

        if (customer == null) return BadRequest(new { message = "Customer not found." });

        var staffId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var orderItems = new List<SaleOrderItem>();
        decimal subTotal = 0;

        foreach (var item in req.Items)
        {
            var part = await db.VehicleParts.FindAsync(item.VehiclePartId);
            if (part == null || !part.IsActive)
                return BadRequest(new { message = $"Part ID {item.VehiclePartId} not found." });

            if (part.StockQuantity < item.Quantity)
                return BadRequest(new { message = $"Insufficient stock for '{part.Name}'. Available: {part.StockQuantity}" });

            var lineTotal = part.Price * item.Quantity;
            orderItems.Add(new SaleOrderItem
            {
                VehiclePartId = item.VehiclePartId,
                Quantity = item.Quantity,
                UnitPrice = part.Price,
                TotalPrice = lineTotal
            });
            subTotal += lineTotal;

            // Deduct stock
            part.StockQuantity -= item.Quantity;

            // Reset low stock alert flag so it fires again if stock drops below 10 after restock
            if (part.StockQuantity < 10) part.LowStockAlertSent = false;
        }

        // Apply loyalty discount if subtotal > 5000
        var discountPercent = subTotal > LoyaltyThreshold ? LoyaltyDiscountPercent : 0m;
        var discountAmount = Math.Round(subTotal * discountPercent / 100, 2);
        var total = subTotal - discountAmount;

        var order = new SaleOrder
        {
            CustomerProfileId = req.CustomerProfileId,
            StaffId = staffId,
            SubTotal = subTotal,
            DiscountPercent = discountPercent,
            DiscountAmount = discountAmount,
            TotalAmount = total,
            IsCredit = req.IsCredit,
            IsPaid = !req.IsCredit,
            PaymentDueDate = req.PaymentDueDate,
            Notes = req.Notes,
            Items = orderItems
        };

        db.SaleOrders.Add(order);

        // Update customer financials
        customer.TotalSpent += total;
        if (req.IsCredit)
        {
            customer.HasPendingCredit = true;
            customer.PendingCreditAmount += total;
            customer.CreditDueDate ??= DateTime.UtcNow.AddMonths(1);
            customer.CreditReminderSent = false;
        }

        await db.SaveChangesAsync();
        await db.Entry(order).Reference(o => o.Customer).LoadAsync();
        await db.Entry(order.Customer).Reference(cp => cp.User).LoadAsync();
        await db.Entry(order).Reference(o => o.Staff).LoadAsync();
        foreach (var item in order.Items)
            await db.Entry(item).Reference(i => i.VehiclePart).LoadAsync();

        // Send invoice email (non-blocking — sale succeeds even if email fails)
        _ = Task.Run(async () =>
        {
            try
            {
                var itemsList = string.Join(", ", order.Items.Select(i => $"{i.VehiclePart.Name} x{i.Quantity}"));
                await emailService.SendSaleInvoiceEmailAsync(
                    order.Customer.User.Email, order.Customer.User.Name, order.Id,
                    order.TotalAmount, order.DiscountAmount, order.CreatedAt, itemsList);
            }
            catch (Exception ex)
            {
                var logger = HttpContext.RequestServices.GetRequiredService<ILogger<SalesController>>();
                logger.LogError(ex, "Failed to send invoice email for sale #{SaleId}", order.Id);
            }

            // If credit sale with due date already reached, send reminder immediately
            if (order.IsCredit && order.PaymentDueDate.HasValue && order.PaymentDueDate.Value <= DateTime.UtcNow)
            {
                try
                {
                    var overdueDays = (int)(DateTime.UtcNow - order.PaymentDueDate.Value).TotalDays;
                    await emailService.SendCreditReminderEmailAsync(
                        order.Customer.User.Email, order.Customer.User.Name,
                        order.TotalAmount, order.PaymentDueDate.Value, overdueDays);
                }
                catch (Exception ex)
                {
                    var logger = HttpContext.RequestServices.GetRequiredService<ILogger<SalesController>>();
                    logger.LogError(ex, "Failed to send credit reminder email for sale #{SaleId}", order.Id);
                }
            }
        });

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, MapToResponse(order));
    }

    // POST api/sales/:id/email — send invoice to customer email
    [HttpPost("{id:int}/email")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> SendInvoiceEmail(int id)
    {
        var so = await db.SaleOrders
            .Include(so => so.Customer).ThenInclude(cp => cp.User)
            .Include(so => so.Items).ThenInclude(i => i.VehiclePart)
            .FirstOrDefaultAsync(so => so.Id == id);

        if (so == null) return NotFound();

        var itemsList = string.Join(", ", so.Items.Select(i => $"{i.VehiclePart.Name} x{i.Quantity}"));
        await emailService.SendSaleInvoiceEmailAsync(
            so.Customer.User.Email, so.Customer.User.Name, so.Id,
            so.TotalAmount, so.DiscountAmount, so.CreatedAt, itemsList);

        return Ok(new { message = "Invoice emailed successfully." });
    }

    // PATCH api/sales/:id/mark-paid
    [HttpPatch("{id:int}/mark-paid")]
    [Authorize(Roles = "Admin,Staff")]
    public async Task<IActionResult> MarkPaid(int id)
    {
        var so = await db.SaleOrders
            .Include(so => so.Customer)
            .FirstOrDefaultAsync(so => so.Id == id);

        if (so == null) return NotFound();

        so.IsPaid = true;
        so.IsCredit = false;

        var customer = so.Customer;
        customer.PendingCreditAmount = Math.Max(0, customer.PendingCreditAmount - so.TotalAmount);
        if (customer.PendingCreditAmount == 0)
        {
            customer.HasPendingCredit = false;
            customer.CreditDueDate = null;
            customer.CreditReminderSent = false;
        }

        await db.SaveChangesAsync();
        return Ok(new { message = "Marked as paid." });
    }

    private static SaleOrderResponse MapToResponse(SaleOrder so) =>
        new(so.Id, so.CustomerProfileId, so.Customer.User.Name, so.Customer.User.Email,
            so.Staff?.Name, so.SubTotal, so.DiscountPercent, so.DiscountAmount, so.TotalAmount,
            so.IsCredit, so.IsPaid, so.PaymentDueDate, so.Notes, so.Status, so.CreatedAt,
            so.Items.Select(i => new SaleItemResponse(i.Id, i.VehiclePartId, i.VehiclePart.Name,
                i.VehiclePart.PartNumber, i.Quantity, i.UnitPrice, i.TotalPrice)).ToList());
}
