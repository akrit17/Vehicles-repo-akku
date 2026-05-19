namespace VehiclePartsAPI.DTOs;

public record CreateAppointmentRequest(
    string ServiceType,
    DateTime AppointmentDate,
    string? Notes
);

public record UpdateAppointmentRequest(
    string? ServiceType,
    DateTime? AppointmentDate,
    string? Status,
    string? Notes
);

public record AppointmentResponse(
    int Id,
    int CustomerProfileId,
    string CustomerName,
    string CustomerEmail,
    string ServiceType,
    DateTime AppointmentDate,
    string Status,
    string? Notes,
    DateTime CreatedAt
);
