using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace ForeclosurePro.API.Models
{
    public class Auction
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        public Guid PropertyId { get; set; }
        
        [ForeignKey("PropertyId")]
        [JsonIgnore]
        public Property? Property { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal ReservePrice { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal MinIncrement { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal CurrentHighestBid { get; set; } = 0;

        public bool IsClosed { get; set; } = false;
    }
}
