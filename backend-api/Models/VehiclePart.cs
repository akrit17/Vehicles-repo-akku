namespace VehiclePartsAPI.Models;

public class VehiclePart
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? Category { get; set; }
    public string? PartNumber { get; set; }
    public decimal Price { get; set; }
    public int StockQuantity { get; set; }
    public int? VendorId { get; set; }
    public Vendor? Vendor { get; set; }
    public bool IsActive { get; set; } = true;
    public bool LowStockAlertSent { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<SaleOrderItem> SaleOrderItems { get; set; } = new List<SaleOrderItem>();
    public ICollection<PurchaseInvoiceItem> PurchaseInvoiceItems { get; set; } = new List<PurchaseInvoiceItem>();
}
