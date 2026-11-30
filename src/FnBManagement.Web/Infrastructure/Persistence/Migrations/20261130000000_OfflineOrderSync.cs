using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
namespace FnBManagement.Web.Infrastructure.Persistence.Migrations;
[DbContext(typeof(FnBManagementDbContext))]
[Migration("20261130000000_OfflineOrderSync")]
public class OfflineOrderSync : Migration
{
    protected override void Up(MigrationBuilder m)
    {
        m.AddColumn<Guid>("ClientOrderId", "Orders", type: "uuid", nullable: true);
        m.AddColumn<string>("SyncHash", "Orders", type: "text", nullable: true);
        m.CreateIndex("IX_Orders_ClientOrderId", "Orders", "ClientOrderId", unique: true);
    }
    protected override void Down(MigrationBuilder m)
    {
        m.DropIndex("IX_Orders_ClientOrderId", "Orders");
        m.DropColumn("ClientOrderId", "Orders");
        m.DropColumn("SyncHash", "Orders");
    }
}