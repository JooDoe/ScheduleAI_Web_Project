using Microsoft.AspNetCore.Mvc;

namespace N8nWebhookApp.Controllers;

public sealed class HomeController : Controller
{
    [HttpGet("/")]
    public IActionResult Index() => View();

    [HttpGet("/Home/Error")]
    public IActionResult Error() => View();
}

