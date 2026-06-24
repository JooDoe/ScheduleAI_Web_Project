namespace N8nWebhookApp.Services;

public sealed class CreateIndividualPlanRequest
{
    public string? PlanName { get; init; }
    public Dictionary<string, object?>? Row { get; init; }
}
