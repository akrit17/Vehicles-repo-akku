namespace VehiclePartsAPI.DTOs;

public record FinancialReportResponse(
    DateTime PeriodStart,
    DateTime PeriodEnd,
    string PeriodType,
    decimal TotalRevenue,
    decimal TotalDiscount,
    decimal TotalPurchaseCost,
    decimal GrossProfit,
    int TotalSalesCount,
    int TotalPurchasesCount,
    List<DailySummary> DailySummaries
);

public record DailySummary(
    DateTime Date,
    decimal Revenue,
    decimal PurchaseCost,
    int SalesCount
);

public record TopSpenderResponse(
    int CustomerProfileId,
    int UserId,
    string Name,
    string Email,
    string? Phone,
    decimal TotalSpent,
    int TotalOrders
);

public record RegularCustomerResponse(
    int CustomerProfileId,
    int UserId,
    string Name,
    string Email,
    string? Phone,
    int TotalOrders,
    DateTime? LastOrderDate
);

public record PendingCreditResponse(
    int CustomerProfileId,
    int UserId,
    string Name,
    string Email,
    string? Phone,
    decimal PendingCreditAmount,
    DateTime? CreditDueDate,
    int OverdueDays
);

public record InventoryReportResponse(
    int TotalParts,
    int LowStockParts,
    int OutOfStockParts,
    decimal TotalInventoryValue,
    List<PartStockSummary> Parts
);

public record PartStockSummary(
    int Id,
    string Name,
    string? Category,
    int StockQuantity,
    decimal Price,
    decimal StockValue,
    string StockStatus
);
