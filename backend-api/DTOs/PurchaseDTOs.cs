namespace VehiclePartsAPI.DTOs;

public record PurchaseItemRequest(
    int VehiclePartId,
    int Quantity,
    decimal UnitPrice
);

public record CreatePurchaseRequest(
    int VendorId,
    List<PurchaseItemRequest> Items,
    DateTime? InvoiceDate = null,
    string? Notes = null
);

public record PurchaseItemResponse(
    int Id,
    int VehiclePartId,
    string PartName,
    int Quantity,
    decimal UnitPrice,
    decimal TotalPrice
);

public record PurchaseInvoiceResponse(
    int Id,
    int VendorId,
    string VendorName,
    string CreatedByName,
    decimal TotalAmount,
    string? Notes,
    DateTime InvoiceDate,
    DateTime CreatedAt,
    List<PurchaseItemResponse> Items
);
