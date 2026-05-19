using Microsoft.EntityFrameworkCore;
using VehiclePartsAPI.Models;

namespace VehiclePartsAPI.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users { get; set; }
    public DbSet<CustomerProfile> CustomerProfiles { get; set; }
    public DbSet<Vendor> Vendors { get; set; }
    public DbSet<VehiclePart> VehicleParts { get; set; }
    public DbSet<Vehicle> Vehicles { get; set; }
    public DbSet<SaleOrder> SaleOrders { get; set; }
    public DbSet<SaleOrderItem> SaleOrderItems { get; set; }
    public DbSet<PurchaseInvoice> PurchaseInvoices { get; set; }
    public DbSet<PurchaseInvoiceItem> PurchaseInvoiceItems { get; set; }
    public DbSet<Appointment> Appointments { get; set; }
    public DbSet<PartRequest> PartRequests { get; set; }
    public DbSet<ServiceReview> ServiceReviews { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Role).HasMaxLength(20);
        });

        modelBuilder.Entity<CustomerProfile>(e =>
        {
            e.HasOne(cp => cp.User).WithOne(u => u.CustomerProfile)
             .HasForeignKey<CustomerProfile>(cp => cp.UserId)
             .OnDelete(DeleteBehavior.Cascade);

            e.Property(cp => cp.TotalSpent).HasColumnType("decimal(18,2)");
            e.Property(cp => cp.PendingCreditAmount).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<VehiclePart>(e =>
        {
            e.Property(p => p.Price).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<SaleOrder>(e =>
        {
            e.Property(so => so.SubTotal).HasColumnType("decimal(18,2)");
            e.Property(so => so.DiscountPercent).HasColumnType("decimal(5,2)");
            e.Property(so => so.DiscountAmount).HasColumnType("decimal(18,2)");
            e.Property(so => so.TotalAmount).HasColumnType("decimal(18,2)");
            // Prevent cascade from both Customer and Staff
            e.HasOne(so => so.Staff).WithMany().HasForeignKey(so => so.StaffId)
             .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<SaleOrderItem>(e =>
        {
            e.Property(i => i.UnitPrice).HasColumnType("decimal(18,2)");
            e.Property(i => i.TotalPrice).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<PurchaseInvoice>(e =>
        {
            e.Property(pi => pi.TotalAmount).HasColumnType("decimal(18,2)");
            e.HasOne(pi => pi.CreatedBy).WithMany().HasForeignKey(pi => pi.CreatedById)
             .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PurchaseInvoiceItem>(e =>
        {
            e.Property(i => i.UnitPrice).HasColumnType("decimal(18,2)");
            e.Property(i => i.TotalPrice).HasColumnType("decimal(18,2)");
        });

        modelBuilder.Entity<Vehicle>(e =>
        {
            e.HasIndex(v => v.VehicleNumber);
        });
    }
}
