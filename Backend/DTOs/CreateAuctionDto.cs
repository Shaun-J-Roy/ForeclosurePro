using System.ComponentModel.DataAnnotations;

namespace ForeclosurePro.API.DTOs
{
    public class CreateAuctionDto
    {
        [Required]
        public Guid PropertyId { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        [Required]
        public decimal ReservePrice { get; set; }

        [Required]
        public decimal MinIncrement { get; set; }
    }
}
