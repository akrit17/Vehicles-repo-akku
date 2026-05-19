namespace VehiclePartsAPI.DTOs;

public record SaleItemRequest(
    int VehiclePartId,
    int Quantity
);

public record CreateSaleRequest(
    int CustomerProfileId,
    List<SaleItemRequest> Items,
    bool IsCredit = false,
    DateTime? PaymentDueDate = null,
    string? Notes = null
);

public record SaleItemResponse(
    int Id,
    int VehiclePartId,
    string PartName,
    string? PartNumber,
    int Quantity,
    decimal UnitPrice,
    decimal TotalPrice
);

public record SaleOrderResponse(
    int Id,
    int CustomerProfileId,
    string CustomerName,
    string CustomerEmail,
    string? StaffName,
    decimal SubTotal,
    decimal DiscountPercent,
    decimal DiscountAmount,
    decimal TotalAmount,
    bool IsCredit,
    bool IsPaid,
    DateTime? PaymentDueDate,
    string? Notes,
    string Status,
    DateTime CreatedAt,
    List<SaleItemResponse> Items
);
