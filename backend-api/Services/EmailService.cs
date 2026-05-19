using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace VehiclePartsAPI.Services;

public class EmailService(IConfiguration config, ILogger<EmailService> logger)
{
    private readonly IConfigurationSection _settings = config.GetSection("EmailSettings");

    public async Task SendEmailAsync(string toEmail, string toName, string subject, string htmlBody)
    {
        var username = _settings["Username"];
        if (string.IsNullOrEmpty(username))
        {
            logger.LogInformation("[EMAIL - not configured] To: {To} | Subject: {Subject}", toEmail, subject);
            return;
        }

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(_settings["FromName"], _settings["From"]));
        message.To.Add(new MailboxAddress(toName, toEmail));
        message.Subject = subject;
        message.Body = new TextPart("html") { Text = htmlBody };

        using var client = new SmtpClient();
        await client.ConnectAsync(_settings["Host"], int.Parse(_settings["Port"]!), SecureSocketOptions.StartTls);
        await client.AuthenticateAsync(username, _settings["Password"]);
        await client.SendAsync(message);
        await client.DisconnectAsync(true);

        logger.LogInformation("Email sent to {To} - Subject: {Subject}", toEmail, subject);
    }

    public async Task SendSaleInvoiceEmailAsync(string toEmail, string toName, int orderId,
        decimal totalAmount, decimal discountAmount, DateTime orderDate, string itemsList)
    {
        var subject = $"Invoice #{orderId} - Vehicle Parts";
        var body = $"""
            <html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#1a237e;color:white;padding:20px;text-align:center;">
              <h1>Vehicle Parts System</h1><h2>Sales Invoice</h2>
            </div>
            <div style="padding:20px;background:#f5f5f5;">
              <p>Dear <strong>{toName}</strong>,</p>
              <p>Thank you for your purchase. Here are your invoice details:</p>
              <table style="width:100%;border-collapse:collapse;background:white;">
                <tr style="background:#e8eaf6;"><th style="padding:10px;border:1px solid #ddd;text-align:left;">Invoice #</th><td style="padding:10px;border:1px solid #ddd;">{orderId}</td></tr>
                <tr><th style="padding:10px;border:1px solid #ddd;text-align:left;">Date</th><td style="padding:10px;border:1px solid #ddd;">{orderDate:dd/MM/yyyy}</td></tr>
                <tr style="background:#e8eaf6;"><th style="padding:10px;border:1px solid #ddd;text-align:left;">Items</th><td style="padding:10px;border:1px solid #ddd;">{itemsList}</td></tr>
                {(discountAmount > 0 ? $"<tr><th style='padding:10px;border:1px solid #ddd;text-align:left;'>Discount (10%)</th><td style='padding:10px;border:1px solid #ddd;color:green;'>-NPR {discountAmount:N2}</td></tr>" : "")}
                <tr style="background:#1a237e;color:white;"><th style="padding:10px;border:1px solid #ddd;text-align:left;">Total Amount</th><td style="padding:10px;border:1px solid #ddd;font-size:18px;font-weight:bold;">NPR {totalAmount:N2}</td></tr>
              </table>
              <p style="margin-top:20px;">For any queries, contact us at support@vehicleparts.com</p>
            </div>
            </body></html>
            """;

        await SendEmailAsync(toEmail, toName, subject, body);
    }

    public async Task SendCreditReminderEmailAsync(string toEmail, string toName,
        decimal amount, DateTime dueDate, int overdueDays)
    {
        var subject = "Payment Reminder - Overdue Credit Balance";
        var body = $"""
            <html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#c62828;color:white;padding:20px;text-align:center;">
              <h1>Vehicle Parts System</h1><h2>Payment Reminder</h2>
            </div>
            <div style="padding:20px;background:#f5f5f5;">
              <p>Dear <strong>{toName}</strong>,</p>
              <p>This is a reminder that you have an overdue credit balance:</p>
              <div style="background:#ffcdd2;padding:15px;border-radius:5px;margin:15px 0;">
                <p><strong>Outstanding Amount:</strong> NPR {amount:N2}</p>
                <p><strong>Due Date:</strong> {dueDate:dd/MM/yyyy}</p>
                <p><strong>Overdue by:</strong> {overdueDays} days</p>
              </div>
              <p>Please make payment as soon as possible to avoid service disruption.</p>
              <p>Contact us at: billing@vehicleparts.com</p>
            </div>
            </body></html>
            """;

        await SendEmailAsync(toEmail, toName, subject, body);
    }

    public async Task SendLowStockAlertAsync(string adminEmail, string adminName,
        string partName, int currentStock, int partId)
    {
        var subject = $"Low Stock Alert: {partName}";
        var body = $"""
            <html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
            <div style="background:#e65100;color:white;padding:20px;text-align:center;">
              <h1>Vehicle Parts System</h1><h2>Low Stock Alert</h2>
            </div>
            <div style="padding:20px;background:#f5f5f5;">
              <p>Dear <strong>{adminName}</strong>,</p>
              <p>The following part has fallen below the minimum stock threshold (10 units):</p>
              <div style="background:#ffe0b2;padding:15px;border-radius:5px;margin:15px 0;">
                <p><strong>Part:</strong> {partName} (ID: {partId})</p>
                <p><strong>Current Stock:</strong> {currentStock} units</p>
              </div>
              <p>Please arrange a purchase order to replenish the stock.</p>
            </div>
            </body></html>
            """;

        await SendEmailAsync(adminEmail, adminName, subject, body);
    }
}
