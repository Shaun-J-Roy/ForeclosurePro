using System.ComponentModel.DataAnnotations;

namespace ForeclosurePro.API.DTOs
{
    public class CreatePaymentDto
    {
        [Required]
        public Guid PropertyId { get; set; }

        [Required]
        public decimal Amount { get; set; }
    }
}
