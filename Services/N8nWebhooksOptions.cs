namespace N8nWebhookApp.Services;

public sealed class N8nWebhooksOptions
{
    public const string SectionName = "N8n";

    public string? AddCourseWebhookUrl { get; init; }
    public string? DeleteCourseWebhookUrl { get; init; }
    public string? EditCourseWebhookUrl { get; init; }
    public string? OpenCoursesTableWebhookUrl { get; init; }
    public string? AddTopicWebhookUrl { get; init; }
    public string? DeleteTopicWebhookUrl { get; init; }
    public string? EditTopicWebhookUrl { get; init; }
    public string? OpenTopicsTableWebhookUrl { get; init; }
    public string? BuildScheduleWebhookUrl { get; init; }
    public string? SaveScheduleWebhookUrl { get; init; }
    public string? DuplicateScheduleWebhookUrl { get; init; }
    public string? IndividualPlanWebhookUrl { get; init; }
    public string? FosWebhookUrl { get; init; }
    public string? CriticalTopicWebhookUrl { get; init; }
    public string? ValidateWebhookUrl { get; init; }
}

