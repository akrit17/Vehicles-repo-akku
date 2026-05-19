namespace VehiclePartsAPI.DTOs;

public record CustomerRegisterRequest(
    string Name,
    string Email,
    string Password,
    string? Phone,
    string? Address
);

public record VehicleRequest(
    string Make,
    string Model,
    int Year,
    string VehicleNumber,
    string? VehicleType,
    string? Color,
    string? EngineType
);

public record VehicleResponse(
    int Id,
    string Make,
    string Model,
    int Year,
    string VehicleNumber,
    string? VehicleType,
    string? Color,
    string? EngineType,
    DateTime CreatedAt
);

public record CustomerResponse(
    int Id,
    int UserId,
    string Name,
    string Email,
    string? Phone,
    string? Address,
    decimal TotalSpent,
    bool HasPendingCredit,
    decimal PendingCreditAmount,
    DateTime? CreditDueDate,
    bool IsActive,
    DateTime CreatedAt,
    List<VehicleResponse> Vehicles
);

public record CustomerUpdateRequest(
    string Name,
    string? Phone,
    string? Address
);
