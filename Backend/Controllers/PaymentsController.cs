using ForeclosurePro.API.Data;
using ForeclosurePro.API.DTOs;
using ForeclosurePro.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace ForeclosurePro.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PaymentsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PaymentsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<PaymentDto>>> GetMyPayments()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
                return Unauthorized();

            IQueryable<Payment> query = _context.Payments.Include(p => p.Buyer);

            // Admins see all payments; Users see only theirs
            if (userRole != "Admin")
            {
                query = query.Where(p => p.BuyerId == userId);
            }

            return await query
                .OrderByDescending(p => p.CreatedAt)
                .Select(p => new PaymentDto
                {
                    Id = p.Id,
                    PropertyId = p.PropertyId,
                    BuyerId = p.BuyerId,
                    BuyerName = p.Buyer != null ? p.Buyer.Name : "Unknown",
                    Amount = p.Amount,
                    Status = p.Status,
                    CreatedAt = p.CreatedAt
                })
                .ToListAsync();
        }

        [HttpPost("process")]
        public async Task<ActionResult<PaymentDto>> ProcessPayment(CreatePaymentDto dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
                return Unauthorized();

            var property = await _context.Properties.FindAsync(dto.PropertyId);
            if (property == null) return NotFound("Property not found.");

            if (property.Status != "Live") return BadRequest("Property is not available for purchase.");

            if (property.Type == "Fixed Price" && dto.Amount < property.BasePrice)
            {
                return BadRequest("Payment amount is less than the base price.");
            }
            else if (property.Type == "Auction")
            {
                // Verify winning bid logic if it's an auction
                var auction = await _context.Auctions.FirstOrDefaultAsync(a => a.PropertyId == property.Id);
                if (auction != null && !auction.IsClosed)
                {
                    return BadRequest("Auction is still active.");
                }
            }

            // Mock successful payment
            var payment = new Payment
            {
                PropertyId = dto.PropertyId,
                BuyerId = userId,
                Amount = dto.Amount,
                Status = "Completed",
                CreatedAt = DateTime.UtcNow
            };

            _context.Payments.Add(payment);
            
            // Mark property as sold
            property.Status = "Sold";

            await _context.SaveChangesAsync();

            var user = await _context.Users.FindAsync(userId);

            return Ok(new PaymentDto
            {
                Id = payment.Id,
                PropertyId = payment.PropertyId,
                BuyerId = payment.BuyerId,
                BuyerName = user?.Name ?? "Unknown",
                Amount = payment.Amount,
                Status = payment.Status,
                CreatedAt = payment.CreatedAt
            });
        }
    }
}
