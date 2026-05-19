namespace VehiclePartsAPI.DTOs;

public record UpsertPartDto(
    string Name,
    string? Description,
    string? Category,
    string? PartNumber,
    decimal Price,
    int StockQuantity,
    int? VendorId
);

public record PartResponse(
    int Id,
    string Name,
    string? Description,
    string? Category,
    string? PartNumber,
    decimal Price,
    int StockQuantity,
    int? VendorId,
    string? VendorName,
    bool IsActive,
    bool LowStockAlertSent,
    DateTime CreatedAt
);
