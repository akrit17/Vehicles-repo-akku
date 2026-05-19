namespace VehiclePartsAPI.Models;

public class SaleOrderItem
{
    public int Id { get; set; }
    public int SaleOrderId { get; set; }
    public SaleOrder SaleOrder { get; set; } = null!;
    public int VehiclePartId { get; set; }
    public VehiclePart VehiclePart { get; set; } = null!;
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal TotalPrice { get; set; }
}
