using Dapper;
using test_pgasol.Server.Data;
using test_pgasol.Server.Models;
using test_pgasol.Server.Models.DTOs;

namespace test_pgasol.Server.Repositories
{
    public interface IEmployeeRepository
    {
        Task<IEnumerable<Employee>> GetAllAsync(string? search = null);
        Task<Employee?> GetByIdAsync(int id);
        Task<int> CreateAsync(EmployeeDto dto);
        Task<bool> UpdateAsync(int id, EmployeeDto dto);
        Task<bool> DeleteAsync(int id);
    }

    public class EmployeeRepository : IEmployeeRepository
    {
        private readonly IDatabaseContext _db;

        public EmployeeRepository(IDatabaseContext db)
        {
            _db = db;
        }

        public async Task<IEnumerable<Employee>> GetAllAsync(string? search = null)
        {
            var sql = @"
                SELECT 
                    e.employee_id   AS EmployeeId,
                    e.employee_name AS EmployeeName,
                    e.department_id AS DepartmentId,
                    d.department_name AS DepartmentName
                FROM employees e
                INNER JOIN departments d ON e.department_id = d.department_id
                WHERE (@Search IS NULL OR e.employee_name LIKE @Search OR d.department_name LIKE @Search)
                ORDER BY e.employee_name";

            using var conn = _db.CreateConnection();
            return await conn.QueryAsync<Employee>(sql, new
            {
                Search = search != null ? $"%{search}%" : null
            });
        }

        public async Task<Employee?> GetByIdAsync(int id)
        {
            const string sql = @"
                SELECT 
                    e.employee_id   AS EmployeeId,
                    e.employee_name AS EmployeeName,
                    e.department_id AS DepartmentId,
                    d.department_name AS DepartmentName
                FROM employees e
                INNER JOIN departments d ON e.department_id = d.department_id
                WHERE e.employee_id = @Id";

            using var conn = _db.CreateConnection();
            return await conn.QueryFirstOrDefaultAsync<Employee>(sql, new { Id = id });
        }

        public async Task<int> CreateAsync(EmployeeDto dto)
        {
            const string sql = "INSERT INTO employees (employee_name, department_id) VALUES (@EmployeeName, @DepartmentId); SELECT LAST_INSERT_ID();";
            using var conn = _db.CreateConnection();
            return await conn.ExecuteScalarAsync<int>(sql, new { dto.EmployeeName, dto.DepartmentId });
        }

        public async Task<bool> UpdateAsync(int id, EmployeeDto dto)
        {
            const string sql = "UPDATE employees SET employee_name = @EmployeeName, department_id = @DepartmentId WHERE employee_id = @Id";
            using var conn = _db.CreateConnection();
            var rows = await conn.ExecuteAsync(sql, new { dto.EmployeeName, dto.DepartmentId, Id = id });
            return rows > 0;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            const string sql = "DELETE FROM employees WHERE employee_id = @Id";
            using var conn = _db.CreateConnection();
            var rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }
    }
}
