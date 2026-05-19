using Microsoft.EntityFrameworkCore;
using VehiclePartsAPI.Data;

namespace VehiclePartsAPI.Services;

// Runs hourly: checks low stock and overdue credit balances, sends email notifications
public class NotificationBackgroundService(IServiceScopeFactory scopeFactory, ILogger<NotificationBackgroundService> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("Notification background service started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            await RunChecksAsync();
            await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
        }
    }

    private async Task RunChecksAsync()
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var emailService = scope.ServiceProvider.GetRequiredService<EmailService>();

        await CheckLowStockAsync(db, emailService);
        await CheckOverdueCreditAsync(db, emailService);
    }

    private async Task CheckLowStockAsync(AppDbContext db, EmailService emailService)
    {
        var lowStockParts = await db.VehicleParts
            .Where(p => p.IsActive && p.StockQuantity < 10 && !p.LowStockAlertSent)
            .ToListAsync();

        if (!lowStockParts.Any()) return;

        var admins = await db.Users
            .Where(u => u.Role == "Admin" && u.IsActive)
            .ToListAsync();

        foreach (var part in lowStockParts)
        {
            foreach (var admin in admins)
            {
                await emailService.SendLowStockAlertAsync(admin.Email, admin.Name, part.Name, part.StockQuantity, part.Id);
            }
            part.LowStockAlertSent = true;
            logger.LogInformation("Low stock alert sent for part {PartName} (stock: {Stock})", part.Name, part.StockQuantity);
        }

        await db.SaveChangesAsync();
    }

    private async Task CheckOverdueCreditAsync(AppDbContext db, EmailService emailService)
    {
        var now = DateTime.UtcNow;

        var overdueCustomers = await db.CustomerProfiles
            .Include(cp => cp.User)
            .Where(cp => cp.HasPendingCredit
                && cp.PendingCreditAmount > 0
                && cp.CreditDueDate.HasValue
                && cp.CreditDueDate.Value <= now
                && !cp.CreditReminderSent)
            .ToListAsync();

        foreach (var customer in overdueCustomers)
        {
            var overdueDays = (int)(now - customer.CreditDueDate!.Value).TotalDays;
            await emailService.SendCreditReminderEmailAsync(
                customer.User.Email,
                customer.User.Name,
                customer.PendingCreditAmount,
                customer.CreditDueDate.Value,
                overdueDays
            );
            customer.CreditReminderSent = true;
            logger.LogInformation("Credit reminder sent to {CustomerName} - overdue {Days} days", customer.User.Name, overdueDays);
        }

        await db.SaveChangesAsync();
    }
}
