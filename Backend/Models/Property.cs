using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ForeclosurePro.API.Models
{
    public class Property
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        public Guid OwnerId { get; set; }
        
        [ForeignKey("OwnerId")]
        public User? Owner { get; set; }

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
        public string PropertyType { get; set; } = "Residential"; // Residential, Commercial, Land

        [Column(TypeName = "decimal(18,2)")]
        public decimal BasePrice { get; set; }

        [Required]
        public string Type { get; set; } = "Fixed Price"; // "Fixed Price" or "Auction"

        public string Status { get; set; } = "Live"; // Draft, Upcoming, Live, Sold, Closed

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
