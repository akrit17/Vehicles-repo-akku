namespace VehiclePartsAPI.Models;

public class PartRequest
{
    public int Id { get; set; }
    public int CustomerProfileId { get; set; }
    public CustomerProfile Customer { get; set; } = null!;
    public string PartName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? VehicleInfo { get; set; }
    public string Status { get; set; } = "Pending"; // Pending, InProgress, Available, Rejected
    public string? AdminResponse { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
