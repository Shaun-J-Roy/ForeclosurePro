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
    public class AuctionsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AuctionsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<AuctionDto>>> GetAuctions()
        {
            return await _context.Auctions
                .Include(a => a.Property)
                .Select(a => new AuctionDto
                {
                    Id = a.Id,
                    PropertyId = a.PropertyId,
                    PropertyTitle = a.Property != null ? a.Property.Title : "Unknown",
                    StartTime = a.StartTime,
                    EndTime = a.EndTime,
                    ReservePrice = a.ReservePrice,
                    MinIncrement = a.MinIncrement,
                    CurrentHighestBid = a.CurrentHighestBid,
                    IsClosed = a.IsClosed
                })
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<AuctionDto>> GetAuction(Guid id)
        {
            var a = await _context.Auctions
                .Include(auc => auc.Property)
                .FirstOrDefaultAsync(auc => auc.Id == id);

            if (a == null) return NotFound();

            return new AuctionDto
            {
                Id = a.Id,
                PropertyId = a.PropertyId,
                PropertyTitle = a.Property != null ? a.Property.Title : "Unknown",
                StartTime = a.StartTime,
                EndTime = a.EndTime,
                ReservePrice = a.ReservePrice,
                MinIncrement = a.MinIncrement,
                CurrentHighestBid = a.CurrentHighestBid,
                IsClosed = a.IsClosed
            };
        }

        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<ActionResult<AuctionDto>> CreateAuction(CreateAuctionDto dto)
        {
            var property = await _context.Properties.FindAsync(dto.PropertyId);
            if (property == null) return BadRequest("Property not found.");

            if (property.Type != "Auction")
                return BadRequest("Property is not listed for auction.");

            var auction = new Auction
            {
                PropertyId = dto.PropertyId,
                StartTime = dto.StartTime,
                EndTime = dto.EndTime,
                ReservePrice = dto.ReservePrice,
                MinIncrement = dto.MinIncrement,
                CurrentHighestBid = 0,
                IsClosed = false
            };

            _context.Auctions.Add(auction);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetAuction), new { id = auction.Id }, new AuctionDto
            {
                Id = auction.Id,
                PropertyId = auction.PropertyId,
                PropertyTitle = property.Title,
                StartTime = auction.StartTime,
                EndTime = auction.EndTime,
                ReservePrice = auction.ReservePrice,
                MinIncrement = auction.MinIncrement,
                CurrentHighestBid = auction.CurrentHighestBid,
                IsClosed = auction.IsClosed
            });
        }

        [Authorize]
        [HttpPost("bid")]
        public async Task<ActionResult<BidDto>> PlaceBid(PlaceBidDto dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
                return Unauthorized();

            var auction = await _context.Auctions.FindAsync(dto.AuctionId);
            if (auction == null) return NotFound("Auction not found.");

            if (auction.IsClosed || DateTime.UtcNow < auction.StartTime || DateTime.UtcNow > auction.EndTime)
                return BadRequest("Auction is not active.");

            var minAcceptableBid = auction.CurrentHighestBid == 0 
                ? auction.ReservePrice 
                : auction.CurrentHighestBid + auction.MinIncrement;

            if (dto.Amount < minAcceptableBid)
                return BadRequest($"Bid must be at least {minAcceptableBid}.");

            var user = await _context.Users.FindAsync(userId);
            if (user == null) return Unauthorized();

            // Anti-sniping logic: extend auction if bid placed within last 5 minutes
            if ((auction.EndTime - DateTime.UtcNow).TotalMinutes < 5)
            {
                auction.EndTime = auction.EndTime.AddMinutes(5);
            }

            auction.CurrentHighestBid = dto.Amount;

            var bid = new Bid
            {
                AuctionId = dto.AuctionId,
                UserId = userId,
                Amount = dto.Amount,
                Timestamp = DateTime.UtcNow
            };

            _context.Bids.Add(bid);
            await _context.SaveChangesAsync();

            return Ok(new BidDto
            {
                Id = bid.Id,
                AuctionId = bid.AuctionId,
                UserId = bid.UserId,
                UserName = user.Name,
                Amount = bid.Amount,
                Timestamp = bid.Timestamp
            });
        }

        [HttpGet("{id}/bids")]
        public async Task<ActionResult<IEnumerable<BidDto>>> GetBidsForAuction(Guid id)
        {
            return await _context.Bids
                .Include(b => b.User)
                .Where(b => b.AuctionId == id)
                .OrderByDescending(b => b.Amount)
                .Select(b => new BidDto
                {
                    Id = b.Id,
                    AuctionId = b.AuctionId,
                    UserId = b.UserId,
                    UserName = b.User != null ? b.User.Name : "Unknown",
                    Amount = b.Amount,
                    Timestamp = b.Timestamp
                })
                .ToListAsync();
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("{id}/close")]
        public async Task<IActionResult> CloseAuction(Guid id)
        {
            var auction = await _context.Auctions.FindAsync(id);
            if (auction == null) return NotFound("Auction not found.");

            auction.IsClosed = true;
            // Optionally, we could set EndTime to now if it hasn't passed yet
            if (auction.EndTime > DateTime.UtcNow)
            {
                auction.EndTime = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}
