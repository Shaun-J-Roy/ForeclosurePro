using System;

namespace ForeclosurePro.API.DTOs
{
    public class AuctionDto
    {
        public Guid Id { get; set; }
        public Guid PropertyId { get; set; }
        public string PropertyTitle { get; set; } = string.Empty;
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public decimal ReservePrice { get; set; }
        public decimal MinIncrement { get; set; }
        public decimal CurrentHighestBid { get; set; }
        public bool IsClosed { get; set; }
    }
}
