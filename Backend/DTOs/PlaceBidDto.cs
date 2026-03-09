using System;
using System.ComponentModel.DataAnnotations;

namespace ForeclosurePro.API.DTOs
{
    public class PlaceBidDto
    {
        [Required]
        public Guid AuctionId { get; set; }

        [Required]
        public decimal Amount { get; set; }
    }
}
