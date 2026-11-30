using FnBManagement.Web.Domain.Entities;
namespace FnBManagement.Web.Application.Abstractions;
public interface IOrderSyncRepository
{
    Task<Order> SaveOnceAsync(Order order, CancellationToken ct);
}