using ForeclosurePro.API.Data;
using ForeclosurePro.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ForeclosurePro.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class UsersController : ControllerBase
    {
        private readonly AppDbContext _context;

        public UsersController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetUsers()
        {
            var users = await _context.Users
                .Select(u => new
                {
                    u.Id,
                    u.Name,
                    u.Email,
                    u.Role,
                    u.IsSuspended,
                    u.CreatedAt
                })
                .ToListAsync();

            return Ok(users);
        }

        [HttpPut("{id}/suspend")]
        public async Task<IActionResult> ToggleSuspend(Guid id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound();

            if (user.Role == "Admin")
            {
                return BadRequest(new { message = "Cannot suspend an admin." });
            }

            user.IsSuspended = !user.IsSuspended;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = user.IsSuspended ? "User suspended." : "User restored.",
                isSuspended = user.IsSuspended
            });
        }
    }
}
