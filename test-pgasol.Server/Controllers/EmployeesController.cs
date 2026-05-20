using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using test_pgasol.Server.Models.DTOs;
using test_pgasol.Server.Repositories;

namespace test_pgasol.Server.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EmployeesController : ControllerBase
    {
        private readonly IEmployeeRepository _repo;

        public EmployeesController(IEmployeeRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll([FromQuery] string? search = null)
        {
            var employees = await _repo.GetAllAsync(search);
            return Ok(employees);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var emp = await _repo.GetByIdAsync(id);
            if (emp == null) return NotFound(new { message = $"Employee with id {id} not found." });
            return Ok(emp);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] EmployeeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.EmployeeName))
                return BadRequest(new { message = "Employee name is required." });

            var newId = await _repo.CreateAsync(dto);
            var created = await _repo.GetByIdAsync(newId);
            return CreatedAtAction(nameof(GetById), new { id = newId }, created);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update(int id, [FromBody] EmployeeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.EmployeeName))
                return BadRequest(new { message = "Employee name is required." });

            var success = await _repo.UpdateAsync(id, dto);
            if (!success) return NotFound(new { message = $"Employee with id {id} not found." });
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var success = await _repo.DeleteAsync(id);
            if (!success) return NotFound(new { message = $"Employee with id {id} not found." });
            return NoContent();
        }
    }
}
