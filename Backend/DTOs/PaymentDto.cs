using System;

namespace ForeclosurePro.API.DTOs
{
    public class PaymentDto
    {
        public Guid Id { get; set; }
        public Guid PropertyId { get; set; }
        public Guid BuyerId { get; set; }
        public string BuyerName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }
}
