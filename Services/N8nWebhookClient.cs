using System.Net.Http.Json;
using Microsoft.Extensions.Options;

namespace N8nWebhookApp.Services;

public sealed class N8nWebhookClient : IN8nWebhookClient
{
    private readonly HttpClient _http;
    private readonly N8nWebhooksOptions _options;

    public N8nWebhookClient(HttpClient http, IOptions<N8nWebhooksOptions> options)
    {
        _http = http;
        _options = options.Value;
    }

    public Task<N8nCallResult> AddCourseAsync(CancellationToken ct) =>
        PostAsync(_options.AddCourseWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> DeleteCourseAsync(CancellationToken ct) =>
        PostAsync(_options.DeleteCourseWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> EditCourseAsync(CancellationToken ct) =>
        PostAsync(_options.EditCourseWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> OpenCoursesTableAsync(CancellationToken ct) =>
        PostAsync(_options.OpenCoursesTableWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> AddTopicAsync(CancellationToken ct) =>
        PostAsync(_options.AddTopicWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> DeleteTopicAsync(CancellationToken ct) =>
        PostAsync(_options.DeleteTopicWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> EditTopicAsync(CancellationToken ct) =>
        PostAsync(_options.EditTopicWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> OpenTopicsTableAsync(CancellationToken ct) =>
        PostAsync(_options.OpenTopicsTableWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> BuildScheduleAsync(CancellationToken ct) =>
        PostAsync(_options.BuildScheduleWebhookUrl, payload: new { }, ct);

    public Task<N8nCallResult> SaveScheduleAsync(SaveScheduleRequest request, CancellationToken ct) =>
        PostAsync(_options.SaveScheduleWebhookUrl, payload: new { rows = request.Rows }, ct);

    public Task<N8nCallResult> DuplicateScheduleAsync(DuplicateScheduleRequest request, CancellationToken ct) =>
        PostAsync(
            _options.DuplicateScheduleWebhookUrl,
            payload: new { newSheetName = request.NewSheetName, rows = request.Rows },
            ct);

    public Task<N8nCallResult> CreateIndividualPlanAsync(CreateIndividualPlanRequest request, CancellationToken ct) =>
        PostAsync(
            _options.IndividualPlanWebhookUrl,
            payload: new { planName = request.PlanName, row = request.Row },
            ct);

    public Task<N8nCallResult> GetFosAsync(FosTopicRequest request, CancellationToken ct) =>
        PostAsync(_options.FosWebhookUrl, payload: new { row = request.Row }, ct);

    public Task<N8nCallResult> GetCriticalTopicAsync(CriticalTopicRequest request, CancellationToken ct) =>
        PostAsync(_options.CriticalTopicWebhookUrl, payload: new { row = request.Row }, ct);

    public Task<N8nCallResult> ValidateAsync(CancellationToken ct) =>
        PostAsync(_options.ValidateWebhookUrl, payload: new { }, ct);

    private async Task<N8nCallResult> PostAsync(string? webhookUrl, object payload, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(webhookUrl))
            return new N8nCallResult(false, 0, "Webhook URL is not configured.");

        try
        {
            using var response = await _http.PostAsJsonAsync(webhookUrl, payload, cancellationToken: ct);
            var body = await response.Content.ReadAsStringAsync(ct);
            return new N8nCallResult(
                Success: response.IsSuccessStatusCode,
                StatusCode: (int)response.StatusCode,
                Body: body);
        }
        catch (Exception ex)
        {
            return new N8nCallResult(false, 0, ex.Message);
        }
    }
}

public readonly record struct N8nCallResult(bool Success, int StatusCode, string Body);

