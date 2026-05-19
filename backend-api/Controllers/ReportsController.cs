using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsAPI.Data;
using VehiclePartsAPI.DTOs;

namespace VehiclePartsAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class ReportsController(AppDbContext db) : ControllerBase
{
    // GET api/reports/financial?type=daily|monthly|yearly&date=2026-04-01
    [HttpGet("financial")]
    public async Task<IActionResult> Financial([FromQuery] string type = "monthly", [FromQuery] string? date = null)
    {
        var refDate = date != null ? DateTime.Parse(date).ToUniversalTime() : DateTime.UtcNow;

        DateTime start, end;
        switch (type.ToLower())
        {
            case "daily":
                start = refDate.Date;
                end = start.AddDays(1);
                break;
            case "yearly":
                start = new DateTime(refDate.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
                end = start.AddYears(1);
                break;
            default: // monthly
                start = new DateTime(refDate.Year, refDate.Month, 1, 0, 0, 0, DateTimeKind.Utc);
                end = start.AddMonths(1);
                break;
        }

        var sales = await db.SaleOrders
            .Where(so => so.CreatedAt >= start && so.CreatedAt < end)
            .ToListAsync();

        var purchases = await db.PurchaseInvoices
            .Where(pi => pi.InvoiceDate >= start && pi.InvoiceDate < end)
            .ToListAsync();

        var totalRevenue = sales.Sum(s => s.TotalAmount);
        var totalDiscount = sales.Sum(s => s.DiscountAmount);
        var totalPurchaseCost = purchases.Sum(p => p.TotalAmount);
        var grossProfit = totalRevenue - totalPurchaseCost;

        // Daily summaries
        var dailySales = sales.GroupBy(s => s.CreatedAt.Date)
            .ToDictionary(g => g.Key, g => new { Revenue = g.Sum(s => s.TotalAmount), Count = g.Count() });
        var dailyPurchases = purchases.GroupBy(p => p.InvoiceDate.Date)
            .ToDictionary(g => g.Key, g => g.Sum(p => p.TotalAmount));

        var allDates = dailySales.Keys.Union(dailyPurchases.Keys).OrderBy(d => d).ToList();
        var dailySummaries = allDates.Select(d => new DailySummary(
            d,
            dailySales.TryGetValue(d, out var s) ? s.Revenue : 0,
            dailyPurchases.TryGetValue(d, out var pc) ? pc : 0,
            dailySales.TryGetValue(d, out var sc) ? sc.Count : 0
        )).ToList();

        return Ok(new FinancialReportResponse(start, end, type, totalRevenue, totalDiscount,
            totalPurchaseCost, grossProfit, sales.Count, purchases.Count, dailySummaries));
    }

    // GET api/reports/inventory
    [HttpGet("inventory")]
    public async Task<IActionResult> Inventory()
    {
        var parts = await db.VehicleParts.Where(p => p.IsActive).ToListAsync();

        var summaries = parts.Select(p =>
        {
            var status = p.StockQuantity == 0 ? "Out of Stock"
                : p.StockQuantity < 10 ? "Low Stock" : "In Stock";
            return new PartStockSummary(p.Id, p.Name, p.Category, p.StockQuantity,
                p.Price, p.Price * p.StockQuantity, status);
        }).ToList();

        return Ok(new InventoryReportResponse(
            parts.Count,
            parts.Count(p => p.StockQuantity < 10 && p.StockQuantity > 0),
            parts.Count(p => p.StockQuantity == 0),
            parts.Sum(p => p.Price * p.StockQuantity),
            summaries
        ));
    }
}
