namespace VehiclePartsAPI.Models;

public class ServiceReview
{
    public int Id { get; set; }
    public int CustomerProfileId { get; set; }
    public CustomerProfile Customer { get; set; } = null!;
    public int Rating { get; set; } // 1-5
    public string? Comment { get; set; }
    public string? ServiceType { get; set; }
    public bool IsPublic { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
