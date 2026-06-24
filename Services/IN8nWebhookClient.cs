
namespace N8nWebhookApp.Services
{
    public interface IN8nWebhookClient
    {
        Task<N8nCallResult> AddCourseAsync(CancellationToken ct);
        Task<N8nCallResult> AddTopicAsync(CancellationToken ct);
        Task<N8nCallResult> BuildScheduleAsync(CancellationToken ct);
        Task<N8nCallResult> DeleteCourseAsync(CancellationToken ct);
        Task<N8nCallResult> DeleteTopicAsync(CancellationToken ct);
        Task<N8nCallResult> EditCourseAsync(CancellationToken ct);
        Task<N8nCallResult> EditTopicAsync(CancellationToken ct);
        Task<N8nCallResult> OpenCoursesTableAsync(CancellationToken ct);
        Task<N8nCallResult> OpenTopicsTableAsync(CancellationToken ct);
        Task<N8nCallResult> SaveScheduleAsync(SaveScheduleRequest request, CancellationToken ct);
        Task<N8nCallResult> DuplicateScheduleAsync(DuplicateScheduleRequest request, CancellationToken ct);
        Task<N8nCallResult> CreateIndividualPlanAsync(CreateIndividualPlanRequest request, CancellationToken ct);
        Task<N8nCallResult> GetFosAsync(FosTopicRequest request, CancellationToken ct);
        Task<N8nCallResult> GetCriticalTopicAsync(CriticalTopicRequest request, CancellationToken ct);
        Task<N8nCallResult> ValidateAsync(CancellationToken ct);
    }
}