using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using test_pgasol.Server.Models.DTOs;
using test_pgasol.Server.Repositories;

namespace test_pgasol.Server.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SpendingsController : ControllerBase
    {
        private readonly ISpendingRepository _repo;

        public SpendingsController(ISpendingRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var spendings = await _repo.GetAllAsync();
            return Ok(spendings);
        }

        /// <summary>Combined JOIN table for the dashboard, sorted by value ASC. Supports search by employee/department name.</summary>
        [HttpGet("combined")]
        public async Task<IActionResult> GetCombined([FromQuery] string? search = null)
        {
            var rows = await _repo.GetCombinedAsync(search);
            return Ok(rows);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var spending = await _repo.GetByIdAsync(id);
            if (spending == null) return NotFound(new { message = $"Spending with id {id} not found." });
            return Ok(spending);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] SpendingDto dto)
        {
            if (dto.Value <= 0)
                return BadRequest(new { message = "Value must be greater than 0." });

            var newId = await _repo.CreateAsync(dto);
            var created = await _repo.GetByIdAsync(newId);
            return CreatedAtAction(nameof(GetById), new { id = newId }, created);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update(int id, [FromBody] SpendingDto dto)
        {
            if (dto.Value <= 0)
                return BadRequest(new { message = "Value must be greater than 0." });

            var success = await _repo.UpdateAsync(id, dto);
            if (!success) return NotFound(new { message = $"Spending with id {id} not found." });
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _repo.DeleteAsync(id);
            if (!success) return NotFound(new { message = $"Spending with id {id} not found." });
            return NoContent();
        }
    }
}
