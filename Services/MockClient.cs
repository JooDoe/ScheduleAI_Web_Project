using N8nWebhookApp.Services;

public class MockClient : IN8nWebhookClient
{
    public Task<N8nCallResult> AddCourseAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> AddTopicAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> BuildScheduleAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> DeleteCourseAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> DeleteTopicAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> EditCourseAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> EditTopicAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> OpenCoursesTableAsync(CancellationToken ct)
    {
        const string body = """
            [
              {"id": 1, "name": "Математика", "credits": 4, "semester": 1},
              {"id": 2, "name": "Физика", "credits": 3, "semester": 1}
            ]
            """;
        return Task.FromResult(new N8nCallResult(true, 200, body));
    }

    public Task<N8nCallResult> OpenTopicsTableAsync(CancellationToken ct)
    {
        const string body = """
            [
              {"id": 1, "title": "Пределы", "course": "Математика", "hours": 8},
              {"id": 2, "title": "Производные", "course": "Математика", "hours": 12}
            ]
            """;
        return Task.FromResult(new N8nCallResult(true, 200, body));
    }

    public Task<N8nCallResult> SaveScheduleAsync(SaveScheduleRequest request, CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> DuplicateScheduleAsync(DuplicateScheduleRequest request, CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> CreateIndividualPlanAsync(CreateIndividualPlanRequest request, CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> GetFosAsync(FosTopicRequest request, CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> GetCriticalTopicAsync(CriticalTopicRequest request, CancellationToken ct)
    {
        throw new NotImplementedException();
    }

    public Task<N8nCallResult> ValidateAsync(CancellationToken ct)
    {
        throw new NotImplementedException();
    }
}