namespace VehiclePartsAPI.Models;

public class CustomerProfile
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public string? Address { get; set; }
    public decimal TotalSpent { get; set; } = 0;
    public bool HasPendingCredit { get; set; } = false;
    public decimal PendingCreditAmount { get; set; } = 0;
    public DateTime? CreditDueDate { get; set; }
    public bool CreditReminderSent { get; set; } = false;

    public ICollection<Vehicle> Vehicles { get; set; } = new List<Vehicle>();
    public ICollection<SaleOrder> SaleOrders { get; set; } = new List<SaleOrder>();
    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
    public ICollection<PartRequest> PartRequests { get; set; } = new List<PartRequest>();
    public ICollection<ServiceReview> ServiceReviews { get; set; } = new List<ServiceReview>();
}
