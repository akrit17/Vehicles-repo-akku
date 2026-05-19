namespace VehiclePartsAPI.Models;

public class Vehicle
{
    public int Id { get; set; }
    public int CustomerProfileId { get; set; }
    public CustomerProfile CustomerProfile { get; set; } = null!;
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int Year { get; set; }
    public string VehicleNumber { get; set; } = string.Empty;
    public string? VehicleType { get; set; }
    public string? Color { get; set; }
    public string? EngineType { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
