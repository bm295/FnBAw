using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.Text.Json;
using FnBManagement.Web.Application.Abstractions;
using FnBManagement.Web.Domain.Entities;
using Microsoft.AspNetCore.Mvc;
namespace FnBManagement.Web.Controllers;
[ApiController]
[Route("api/orders/sync")]
public class OrderSyncController(IOrderSyncRepository repository) : ControllerBase
{
    public record Line(int MenuItemId, [Required, StringLength(160, MinimumLength = 2)] string MenuItemName,
        [Range(1,999)] int Quantity, [Range(typeof(decimal),"0.01","99999999.99")] decimal UnitPrice);
    public record Request(Guid ClientOrderId, DateTimeOffset OrderedAtUtc, [Required, MinLength(1), MaxLength(100)] List<Line> Lines);
    [HttpPost]
    public async Task<IActionResult> Sync(Request request, CancellationToken ct)
    {
        if (request.ClientOrderId == Guid.Empty || request.OrderedAtUtc == default ||
            request.OrderedAtUtc > DateTimeOffset.UtcNow.AddMinutes(5) ||
            request.Lines.Any(x => x is null || x.MenuItemId <= 0 || decimal.Round(x.UnitPrice,2) != x.UnitPrice) ||
            request.Lines.Sum(x => x.Quantity * x.UnitPrice) > 99999999.99m)
            return BadRequest("Invalid order.");
        var hash = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(request)));
        var order = new Order { ClientOrderId = request.ClientOrderId, SyncHash = hash,
            OrderedAtUtc = request.OrderedAtUtc.UtcDateTime,
            Lines = request.Lines.Select(x => new OrderLineItem { MenuItemId = x.MenuItemId, MenuItemName = x.MenuItemName, Quantity = x.Quantity, UnitPrice = x.UnitPrice }).ToList() };
        var saved = await repository.SaveOnceAsync(order, ct);
        if (saved.SyncHash != hash) return Conflict("Order ID already used with different content.");
        return Ok(new { orderId = saved.Id, clientOrderId = request.ClientOrderId });
    }
}