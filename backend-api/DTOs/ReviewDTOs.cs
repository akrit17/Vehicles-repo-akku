namespace VehiclePartsAPI.DTOs;

public record CreateReviewRequest(
    int Rating,
    string? Comment,
    string? ServiceType
);

public record ReviewResponse(
    int Id,
    int CustomerProfileId,
    string CustomerName,
    int Rating,
    string? Comment,
    string? ServiceType,
    bool IsPublic,
    DateTime CreatedAt
);
