using ForeclosurePro.API.Data;
using Microsoft.EntityFrameworkCore;

namespace ForeclosurePro.API.Services
{
    public class AuctionClosingService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<AuctionClosingService> _logger;

        public AuctionClosingService(IServiceProvider serviceProvider, ILogger<AuctionClosingService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Auction Closing Service is starting.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await CloseExpiredAuctionsAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error occurred executing Auction Closing Service.");
                }

                // Check every 30 seconds
                await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);
            }
        }

        private async Task CloseExpiredAuctionsAsync()
        {
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var now = DateTime.UtcNow;

            // Find all auctions that have ended but are not yet marked as closed
            var expiredAuctions = await dbContext.Auctions
                .Where(a => a.EndTime <= now && !a.IsClosed)
                .ToListAsync();

            if (expiredAuctions.Any())
            {
                foreach (var auction in expiredAuctions)
                {
                    auction.IsClosed = true;
                    
                    var property = await dbContext.Properties.FindAsync(auction.PropertyId);
                    if (property != null)
                    {
                        if (auction.CurrentHighestBid >= auction.ReservePrice && auction.CurrentHighestBid > 0)
                        {
                            // Find the highest bidder to mark them as the buyer
                            var winningBid = await dbContext.Bids
                                .Where(b => b.AuctionId == auction.Id)
                                .OrderByDescending(b => b.Amount)
                                .FirstOrDefaultAsync();

                            if (winningBid != null)
                            {
                                property.Status = "Sold";

                                var notif = new Models.Notification
                                {
                                    UserId = winningBid.UserId,
                                    Title = "Auction Won!",
                                    Message = $"Congratulations! You won the auction for {property.Title} with a bid of ${winningBid.Amount:N0}.",
                                    CreatedAt = DateTime.UtcNow
                                };
                                dbContext.Notifications.Add(notif);
                                
                                var payment = new Models.Payment
                                {
                                    BuyerId = winningBid.UserId,
                                    PropertyId = property.Id,
                                    Amount = auction.CurrentHighestBid,
                                    Status = "Completed",
                                    CreatedAt = DateTime.UtcNow
                                };
                                dbContext.Payments.Add(payment);
                            }
                        }
                        else
                        {
                            // Reserve not met or no bids
                            property.Status = "Live (Unsold)";
                        }
                    }
                }

                await dbContext.SaveChangesAsync();
                _logger.LogInformation($"Closed and settled {expiredAuctions.Count} expired auctions.");
            }
        }
    }
}
