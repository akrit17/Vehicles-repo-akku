namespace VehiclePartsAPI.DTOs;

public record RegisterRequest(
    string Name,
    string Email,
    string Password,
    string? Phone,
    string? Address
);

public record StaffRegisterRequest(
    string Name,
    string Email,
    string Password,
    string? Phone,
    string Role // Staff or Admin
);

public record LoginRequest(string Email, string Password);

public record AuthResponse(
    string Token,
    int UserId,
    string Name,
    string Email,
    string Role,
    int? CustomerProfileId
);
