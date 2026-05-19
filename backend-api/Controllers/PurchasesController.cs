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
[Authorize(Roles = "Admin")]
public class PurchasesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var total = await db.PurchaseInvoices.CountAsync();
        var invoices = await db.PurchaseInvoices
            .Include(pi => pi.Vendor)
            .Include(pi => pi.CreatedBy)
            .Include(pi => pi.Items).ThenInclude(i => i.VehiclePart)
            .OrderByDescending(pi => pi.InvoiceDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(pi => MapToResponse(pi))
            .ToListAsync();

        return Ok(new { total, page, pageSize, data = invoices });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var pi = await db.PurchaseInvoices
            .Include(pi => pi.Vendor)
            .Include(pi => pi.CreatedBy)
            .Include(pi => pi.Items).ThenInclude(i => i.VehiclePart)
            .FirstOrDefaultAsync(pi => pi.Id == id);

        if (pi == null) return NotFound();
        return Ok(MapToResponse(pi));
    }

    // POST api/purchases — creates invoice and updates part stock
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreatePurchaseRequest req)
    {
        var vendor = await db.Vendors.FindAsync(req.VendorId);
        if (vendor == null || !vendor.IsActive)
            return BadRequest(new { message = "Vendor not found." });

        var adminId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var invoiceItems = new List<PurchaseInvoiceItem>();
        decimal totalAmount = 0;

        foreach (var item in req.Items)
        {
            var part = await db.VehicleParts.FindAsync(item.VehiclePartId);
            if (part == null || !part.IsActive)
                return BadRequest(new { message = $"Part ID {item.VehiclePartId} not found." });

            var lineTotal = item.UnitPrice * item.Quantity;
            invoiceItems.Add(new PurchaseInvoiceItem
            {
                VehiclePartId = item.VehiclePartId,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice,
                TotalPrice = lineTotal
            });
            totalAmount += lineTotal;

            // Replenish stock
            part.StockQuantity += item.Quantity;
            if (part.StockQuantity >= 10) part.LowStockAlertSent = false;
        }

        var invoice = new PurchaseInvoice
        {
            VendorId = req.VendorId,
            CreatedById = adminId,
            TotalAmount = totalAmount,
            Notes = req.Notes,
            InvoiceDate = req.InvoiceDate ?? DateTime.UtcNow,
            Items = invoiceItems
        };

        db.PurchaseInvoices.Add(invoice);
        await db.SaveChangesAsync();
        await db.Entry(invoice).Reference(i => i.Vendor).LoadAsync();
        await db.Entry(invoice).Reference(i => i.CreatedBy).LoadAsync();
        foreach (var item in invoice.Items)
            await db.Entry(item).Reference(i => i.VehiclePart).LoadAsync();

        return CreatedAtAction(nameof(GetById), new { id = invoice.Id }, MapToResponse(invoice));
    }

    private static PurchaseInvoiceResponse MapToResponse(PurchaseInvoice pi) =>
        new(pi.Id, pi.VendorId, pi.Vendor.Name, pi.CreatedBy.Name, pi.TotalAmount, pi.Notes,
            pi.InvoiceDate, pi.CreatedAt,
            pi.Items.Select(i => new PurchaseItemResponse(i.Id, i.VehiclePartId,
                i.VehiclePart.Name, i.Quantity, i.UnitPrice, i.TotalPrice)).ToList());
}
