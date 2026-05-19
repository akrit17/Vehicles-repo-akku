namespace VehiclePartsAPI.DTOs;

public record CreatePartRequestDto(
    string PartName,
    string? Description,
    string? VehicleInfo
);

public record UpdatePartRequestStatusDto(
    string Status,
    string? AdminResponse
);

public record PartRequestResponse(
    int Id,
    int CustomerProfileId,
    string CustomerName,
    string PartName,
    string? Description,
    string? VehicleInfo,
    string Status,
    string? AdminResponse,
    DateTime CreatedAt
);
