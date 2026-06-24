namespace N8nWebhookApp.Services;

public sealed class DuplicateScheduleRequest
{
    public string? NewSheetName { get; init; }
    public List<Dictionary<string, object?>>? Rows { get; init; }
}
