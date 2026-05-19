namespace VehiclePartsAPI.DTOs;

public record VendorRequest(
    string Name,
    string? Email,
    string? Phone,
    string? Address,
    string? ContactPerson
);

public record VendorResponse(
    int Id,
    string Name,
    string? Email,
    string? Phone,
    string? Address,
    string? ContactPerson,
    bool IsActive,
    int PartsCount,
    DateTime CreatedAt
);
