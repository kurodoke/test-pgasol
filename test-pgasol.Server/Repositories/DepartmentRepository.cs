using Dapper;
using test_pgasol.Server.Data;
using test_pgasol.Server.Models;
using test_pgasol.Server.Models.DTOs;

namespace test_pgasol.Server.Repositories
{
    public interface IDepartmentRepository
    {
        Task<IEnumerable<Department>> GetAllAsync();
        Task<Department?> GetByIdAsync(int id);
        Task<int> CreateAsync(DepartmentDto dto);
        Task<bool> UpdateAsync(int id, DepartmentDto dto);
        Task<bool> DeleteAsync(int id);
    }

    public class DepartmentRepository : IDepartmentRepository
    {
        private readonly IDatabaseContext _db;

        public DepartmentRepository(IDatabaseContext db)
        {
            _db = db;
        }

        public async Task<IEnumerable<Department>> GetAllAsync()
        {
            const string sql = "SELECT department_id AS DepartmentId, department_name AS DepartmentName FROM departments ORDER BY department_name";
            using var conn = _db.CreateConnection();
            return await conn.QueryAsync<Department>(sql);
        }

        public async Task<Department?> GetByIdAsync(int id)
        {
            const string sql = "SELECT department_id AS DepartmentId, department_name AS DepartmentName FROM departments WHERE department_id = @Id";
            using var conn = _db.CreateConnection();
            return await conn.QueryFirstOrDefaultAsync<Department>(sql, new { Id = id });
        }

        public async Task<int> CreateAsync(DepartmentDto dto)
        {
            const string sql = "INSERT INTO departments (department_name) VALUES (@DepartmentName); SELECT LAST_INSERT_ID();";
            using var conn = _db.CreateConnection();
            return await conn.ExecuteScalarAsync<int>(sql, new { dto.DepartmentName });
        }

        public async Task<bool> UpdateAsync(int id, DepartmentDto dto)
        {
            const string sql = "UPDATE departments SET department_name = @DepartmentName WHERE department_id = @Id";
            using var conn = _db.CreateConnection();
            var rows = await conn.ExecuteAsync(sql, new { dto.DepartmentName, Id = id });
            return rows > 0;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            const string sql = "DELETE FROM departments WHERE department_id = @Id";
            using var conn = _db.CreateConnection();
            var rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }
    }
}
