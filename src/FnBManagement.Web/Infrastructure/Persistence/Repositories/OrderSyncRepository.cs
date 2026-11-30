using FnBManagement.Web.Application.Abstractions;
using FnBManagement.Web.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Npgsql;
namespace FnBManagement.Web.Infrastructure.Persistence.Repositories;
public class OrderSyncRepository(FnBManagementDbContext db) : IOrderSyncRepository
{
    public async Task<Order> SaveOnceAsync(Order order, CancellationToken ct)
    {
        var existing = await db.Orders.AsNoTracking().FirstOrDefaultAsync(x => x.ClientOrderId == order.ClientOrderId, ct);
        if (existing != null) return existing;
        db.Orders.Add(order);
        try { await db.SaveChangesAsync(ct); return order; }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: "23505", ConstraintName: "IX_Orders_ClientOrderId" })
        {
            db.ChangeTracker.Clear();
            return await db.Orders.AsNoTracking().SingleAsync(x => x.ClientOrderId == order.ClientOrderId, ct);
        }
    }
}