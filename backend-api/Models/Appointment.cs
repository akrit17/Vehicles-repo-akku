namespace VehiclePartsAPI.Models;

public class Appointment
{
    public int Id { get; set; }
    public int CustomerProfileId { get; set; }
    public CustomerProfile Customer { get; set; } = null!;
    public string ServiceType { get; set; } = string.Empty;
    public DateTime AppointmentDate { get; set; }
    public string Status { get; set; } = "Pending"; // Pending, Confirmed, Completed, Cancelled
    public string? Notes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
