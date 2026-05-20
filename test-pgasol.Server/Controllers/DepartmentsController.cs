using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using test_pgasol.Server.Models.DTOs;
using test_pgasol.Server.Repositories;

namespace test_pgasol.Server.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DepartmentsController : ControllerBase
    {
        private readonly IDepartmentRepository _repo;

        public DepartmentsController(IDepartmentRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var departments = await _repo.GetAllAsync();
            return Ok(departments);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var dept = await _repo.GetByIdAsync(id);
            if (dept == null) return NotFound(new { message = $"Department with id {id} not found." });
            return Ok(dept);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] DepartmentDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.DepartmentName))
                return BadRequest(new { message = "Department name is required." });

            var newId = await _repo.CreateAsync(dto);
            var created = await _repo.GetByIdAsync(newId);
            return CreatedAtAction(nameof(GetById), new { id = newId }, created);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update(int id, [FromBody] DepartmentDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.DepartmentName))
                return BadRequest(new { message = "Department name is required." });

            var success = await _repo.UpdateAsync(id, dto);
            if (!success) return NotFound(new { message = $"Department with id {id} not found." });
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _repo.DeleteAsync(id);
            if (!success) return NotFound(new { message = $"Department with id {id} not found." });
            return NoContent();
        }
    }
}
