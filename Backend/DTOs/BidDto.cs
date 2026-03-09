using System;

namespace ForeclosurePro.API.DTOs
{
    public class BidDto
    {
        public Guid Id { get; set; }
        public Guid AuctionId { get; set; }
        public Guid UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateTime Timestamp { get; set; }
    }
}
