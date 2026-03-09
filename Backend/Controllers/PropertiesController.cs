using ForeclosurePro.API.Data;
using ForeclosurePro.API.DTOs;
using ForeclosurePro.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace ForeclosurePro.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PropertiesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PropertiesController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<PropertyDto>>> GetProperties()
        {
            var properties = await _context.Properties
                .Include(p => p.Owner)
                .Select(p => new PropertyDto
                {
                    Id = p.Id,
                    OwnerId = p.OwnerId,
                    OwnerName = p.Owner != null ? p.Owner.Name : "Unknown",
                    Title = p.Title,
                    Description = p.Description,
                    Address = p.Address,
                    City = p.City,
                    State = p.State,
                    PropertyType = p.PropertyType,
                    BasePrice = p.BasePrice,
                    Type = p.Type,
                    Status = p.Status,
                    CreatedAt = p.CreatedAt
                })
                .ToListAsync();

            return properties;
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<PropertyDto>> GetProperty(Guid id)
        {
            var p = await _context.Properties
                .Include(prop => prop.Owner)
                .FirstOrDefaultAsync(prop => prop.Id == id);

            if (p == null)
            {
                return NotFound();
            }

            return new PropertyDto
            {
                Id = p.Id,
                OwnerId = p.OwnerId,
                OwnerName = p.Owner != null ? p.Owner.Name : "Unknown",
                Title = p.Title,
                Description = p.Description,
                Address = p.Address,
                City = p.City,
                State = p.State,
                PropertyType = p.PropertyType,
                BasePrice = p.BasePrice,
                Type = p.Type,
                Status = p.Status,
                CreatedAt = p.CreatedAt
            };
        }

        [Authorize]
        [HttpPost]
        public async Task<ActionResult<PropertyDto>> PostProperty(CreatePropertyDto dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out Guid userId))
            {
                return Unauthorized();
            }

            var property = new Property
            {
                OwnerId = userId,
                Title = dto.Title,
                Description = dto.Description,
                Address = dto.Address,
                City = dto.City,
                State = dto.State,
                PropertyType = dto.PropertyType,
                BasePrice = dto.BasePrice,
                Type = dto.Type,
                Status = "Live", // Default to live for this version
                CreatedAt = DateTime.UtcNow
            };

            _context.Properties.Add(property);
            await _context.SaveChangesAsync();

            // Load the owner for the DTO
            await _context.Entry(property).Reference(p => p.Owner).LoadAsync();

            var returnDto = new PropertyDto
            {
                Id = property.Id,
                OwnerId = property.OwnerId,
                OwnerName = property.Owner?.Name ?? "Unknown",
                Title = property.Title,
                Description = property.Description,
                Address = property.Address,
                City = property.City,
                State = property.State,
                PropertyType = property.PropertyType,
                BasePrice = property.BasePrice,
                Type = property.Type,
                Status = property.Status,
                CreatedAt = property.CreatedAt
            };

            return CreatedAtAction(nameof(GetProperty), new { id = property.Id }, returnDto);
        }

        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProperty(Guid id)
        {
            var property = await _context.Properties.FindAsync(id);
            if (property == null)
            {
                return NotFound();
            }

            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userRole = User.FindFirst(ClaimTypes.Role)?.Value;

            if (property.OwnerId.ToString() != userIdString && userRole != "Admin")
            {
                return Forbid();
            }

            _context.Properties.Remove(property);
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}
