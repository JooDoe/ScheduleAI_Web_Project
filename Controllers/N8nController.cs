using Microsoft.AspNetCore.Mvc;
using N8nWebhookApp.Services;

namespace N8nWebhookApp.Controllers;

[ApiController]
[Route("api/n8n")]
public sealed class N8nController : ControllerBase
{
    private readonly IN8nWebhookClient _client;

    public N8nController(IN8nWebhookClient client)
    {
        _client = client;
    }

    [HttpPost("add-course")]
    public async Task<IActionResult> AddCourse(CancellationToken ct)
    {
        var result = await _client.AddCourseAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("delete-course")]
    public async Task<IActionResult> DeleteCourse(CancellationToken ct)
    {
        var result = await _client.DeleteCourseAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("edit-course")]
    public async Task<IActionResult> EditCourse(CancellationToken ct)
    {
        var result = await _client.EditCourseAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("open-courses-table")]
    public async Task<IActionResult> OpenCoursesTable(CancellationToken ct)
    {
        var result = await _client.OpenCoursesTableAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("add-topic")]
    public async Task<IActionResult> AddTopic(CancellationToken ct)
    {
        var result = await _client.AddTopicAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("delete-topic")]
    public async Task<IActionResult> DeleteTopic(CancellationToken ct)
    {
        var result = await _client.DeleteTopicAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("edit-topic")]
    public async Task<IActionResult> EditTopic(CancellationToken ct)
    {
        var result = await _client.EditTopicAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("open-topics-table")]
    public async Task<IActionResult> OpenTopicsTable(CancellationToken ct)
    {
        var result = await _client.OpenTopicsTableAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("build-schedule")]
    public async Task<IActionResult> BuildSchedule(CancellationToken ct)
    {
        var result = await _client.BuildScheduleAsync(ct);
        return ToHttpResult(result);
    }

    [HttpPost("save-schedule")]
    public async Task<IActionResult> SaveSchedule([FromBody] SaveScheduleRequest? request, CancellationToken ct)
    {
        if (request?.Rows is not { Count: > 0 })
        {
            return BadRequest(new N8nCallResult(
                Success: false,
                StatusCode: 400,
                Body: "Нет строк для сохранения. Отредактируйте таблицу и попробуйте снова."));
        }

        var result = await _client.SaveScheduleAsync(request, ct);
        return ToHttpResult(result);
    }

    [HttpPost("duplicate-schedule")]
    public async Task<IActionResult> DuplicateSchedule(
        [FromBody] DuplicateScheduleRequest? request,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request?.NewSheetName))
        {
            return BadRequest(new N8nCallResult(
                Success: false,
                StatusCode: 400,
                Body: "Укажите название нового листа."));
        }

        if (request.Rows is not { Count: > 0 })
        {
            return BadRequest(new N8nCallResult(
                Success: false,
                StatusCode: 400,
                Body: "Нет данных расписания для дублирования. Сначала составьте расписание."));
        }

        var result = await _client.DuplicateScheduleAsync(request, ct);
        return ToHttpResult(result);
    }

    [HttpPost("individual-plan")]
    public async Task<IActionResult> CreateIndividualPlan(
        [FromBody] CreateIndividualPlanRequest? request,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request?.PlanName))
        {
            return BadRequest(new N8nCallResult(
                Success: false,
                StatusCode: 400,
                Body: "Укажите название индивидуального плана."));
        }

        if (request.Row is not { Count: > 0 })
        {
            return BadRequest(new N8nCallResult(
                Success: false,
                StatusCode: 400,
                Body: "Нет данных строки темы для создания плана."));
        }

        var result = await _client.CreateIndividualPlanAsync(request, ct);
        return ToHttpResult(result);
    }

    [HttpPost("fos")]
    public async Task<IActionResult> GetFos([FromBody] FosTopicRequest? request, CancellationToken ct)
    {
        if (request?.Row is not { Count: > 0 })
        {
            return BadRequest(new N8nCallResult(
                Success: false,
                StatusCode: 400,
                Body: "Нет данных строки темы для ФОС."));
        }

        var result = await _client.GetFosAsync(request, ct);
        return ToHttpResult(result);
    }

    [HttpPost("critical-topic")]
    public async Task<IActionResult> GetCriticalTopic(
        [FromBody] CriticalTopicRequest? request,
        CancellationToken ct)
    {
        if (request?.Row is not { Count: > 0 })
        {
            return BadRequest(new N8nCallResult(
                Success: false,
                StatusCode: 400,
                Body: "Нет данных строки курса для критической темы."));
        }

        var result = await _client.GetCriticalTopicAsync(request, ct);
        return ToHttpResult(result);
    }

    [HttpPost("validate")]
    public async Task<IActionResult> Validate(CancellationToken ct)
    {
        var result = await _client.ValidateAsync(ct);
        return ToHttpResult(result);
    }

    private IActionResult ToHttpResult(N8nCallResult result)
    {
        if (result.Success)
            return Ok(result);

        if (result.StatusCode is >= 400 and <= 599)
            return StatusCode(result.StatusCode, result);

        return BadRequest(result);
    }
}

