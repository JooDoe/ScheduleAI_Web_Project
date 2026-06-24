namespace N8nWebhookApp.Services;

public sealed class SaveScheduleRequest
{
    public List<Dictionary<string, object?>>? Rows { get; init; }
}
