using ForeclosurePro.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;
using System.Security.Claims;

namespace ForeclosurePro.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class AnalyticsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AnalyticsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet("admin")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAdminAnalytics()
        {
            var totalUsers = await _context.Users.CountAsync();
            var activeProperties = await _context.Properties.CountAsync(p => p.Status == "Live");
            var closedAuctions = await _context.Auctions.CountAsync(a => a.IsClosed);
            var completedPayments = await _context.Payments.Where(p => p.Status == "Completed").SumAsync(p => p.Amount);

            // Call the Stored Procedure with Cursor
            var totalFeesParam = new MySqlConnector.MySqlParameter
            {
                ParameterName = "total_fees",
                MySqlDbType = MySqlConnector.MySqlDbType.Decimal,
                Direction = System.Data.ParameterDirection.Output
            };

            await _context.Database.ExecuteSqlRawAsync("CALL CalculateTotalPlatformFees(@total_fees)", totalFeesParam);
            var totalFees = totalFeesParam.Value != DBNull.Value ? (decimal)totalFeesParam.Value : 0m;

            return Ok(new
            {
                TotalUsers = totalUsers,
                ActiveProperties = activeProperties,
                ClosedAuctions = closedAuctions,
                TotalRevenue = completedPayments,
                TotalFees = totalFees
            });
        }

        [HttpGet("user")]
        public async Task<IActionResult> GetUserAnalytics()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
                return Unauthorized();

            var myProperties = await _context.Properties.CountAsync(p => p.OwnerId == userId);
            var myBids = await _context.Bids.CountAsync(b => b.UserId == userId);
            var myPurchases = await _context.Payments.Where(p => p.BuyerId == userId && p.Status == "Completed").SumAsync(p => p.Amount);

            return Ok(new
            {
                ListedProperties = myProperties,
                TotalBidsPlaced = myBids,
                TotalSpent = myPurchases
            });
        }
    }
}
