namespace VehiclePartsAPI.Models;

public class SaleOrder
{
    public int Id { get; set; }
    public int CustomerProfileId { get; set; }
    public CustomerProfile Customer { get; set; } = null!;
    public int? StaffId { get; set; }
    public User? Staff { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountPercent { get; set; } = 0;
    public decimal DiscountAmount { get; set; } = 0;
    public decimal TotalAmount { get; set; }
    public bool IsCredit { get; set; } = false;
    public bool IsPaid { get; set; } = true;
    public DateTime? PaymentDueDate { get; set; }
    public string? Notes { get; set; }
    public string Status { get; set; } = "Completed";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<SaleOrderItem> Items { get; set; } = new List<SaleOrderItem>();
}
