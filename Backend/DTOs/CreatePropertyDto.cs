using System.ComponentModel.DataAnnotations;

namespace ForeclosurePro.API.DTOs
{
    public class CreatePropertyDto
    {
        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string Address { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string City { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string State { get; set; } = string.Empty;

        [Required]
        public string PropertyType { get; set; } = "Residential";

        [Required]
        public decimal BasePrice { get; set; }

        [Required]
        public string Type { get; set; } = "Fixed Price"; 
    }
}
