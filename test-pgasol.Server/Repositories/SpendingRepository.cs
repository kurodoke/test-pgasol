using Dapper;
using test_pgasol.Server.Data;
using test_pgasol.Server.Models;
using test_pgasol.Server.Models.DTOs;

namespace test_pgasol.Server.Repositories
{
    public interface ISpendingRepository
    {
        Task<IEnumerable<Spending>> GetAllAsync();
        Task<Spending?> GetByIdAsync(int id);
        Task<int> CreateAsync(SpendingDto dto);
        Task<bool> UpdateAsync(int id, SpendingDto dto);
        Task<bool> DeleteAsync(int id);

        /// <summary>Combined JOIN query for the dashboard table, sorted by value ASC.</summary>
        Task<IEnumerable<SpendingReportRow>> GetCombinedAsync(string? search = null);

        /// <summary>Report query with year/month/value range filter.</summary>
        Task<IEnumerable<SpendingReportRow>> GetReportAsync(ReportFilterDto filter);
    }

    public class SpendingRepository : ISpendingRepository
    {
        private readonly IDatabaseContext _db;

        public SpendingRepository(IDatabaseContext db)
        {
            _db = db;
        }

        public async Task<IEnumerable<Spending>> GetAllAsync()
        {
            const string sql = @"
                SELECT 
                    s.spending_id   AS SpendingId,
                    s.employee_id   AS EmployeeId,
                    e.employee_name AS EmployeeName,
                    s.spending_date AS SpendingDate,
                    s.value         AS Value
                FROM spendings s
                INNER JOIN employees e ON s.employee_id = e.employee_id
                ORDER BY s.spending_date DESC";

            using var conn = _db.CreateConnection();
            return await conn.QueryAsync<Spending>(sql);
        }

        public async Task<Spending?> GetByIdAsync(int id)
        {
            const string sql = @"
                SELECT 
                    s.spending_id   AS SpendingId,
                    s.employee_id   AS EmployeeId,
                    e.employee_name AS EmployeeName,
                    s.spending_date AS SpendingDate,
                    s.value         AS Value
                FROM spendings s
                INNER JOIN employees e ON s.employee_id = e.employee_id
                WHERE s.spending_id = @Id";

            using var conn = _db.CreateConnection();
            return await conn.QueryFirstOrDefaultAsync<Spending>(sql, new { Id = id });
        }

        public async Task<int> CreateAsync(SpendingDto dto)
        {
            const string sql = "INSERT INTO spendings (employee_id, spending_date, value) VALUES (@EmployeeId, @SpendingDate, @Value); SELECT LAST_INSERT_ID();";
            using var conn = _db.CreateConnection();
            return await conn.ExecuteScalarAsync<int>(sql, new { dto.EmployeeId, dto.SpendingDate, dto.Value });
        }

        public async Task<bool> UpdateAsync(int id, SpendingDto dto)
        {
            const string sql = "UPDATE spendings SET employee_id = @EmployeeId, spending_date = @SpendingDate, value = @Value WHERE spending_id = @Id";
            using var conn = _db.CreateConnection();
            var rows = await conn.ExecuteAsync(sql, new { dto.EmployeeId, dto.SpendingDate, dto.Value, Id = id });
            return rows > 0;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            const string sql = "DELETE FROM spendings WHERE spending_id = @Id";
            using var conn = _db.CreateConnection();
            var rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }

        public async Task<IEnumerable<SpendingReportRow>> GetCombinedAsync(string? search = null)
        {
            const string sql = @"
                SELECT 
                    e.employee_name   AS EmployeeName,
                    d.department_name AS DepartmentName,
                    s.spending_date   AS SpendingDate,
                    s.value           AS Value
                FROM spendings s
                INNER JOIN employees   e ON s.employee_id   = e.employee_id
                INNER JOIN departments d ON e.department_id = d.department_id
                WHERE (
                    @Search IS NULL
                    OR e.employee_name   LIKE @Search
                    OR d.department_name LIKE @Search
                )
                ORDER BY s.spending_date DESC";

            using var conn = _db.CreateConnection();
            return await conn.QueryAsync<SpendingReportRow>(sql, new
            {
                Search = search != null ? $"%{search}%" : null
            });
        }

        public async Task<IEnumerable<SpendingReportRow>> GetReportAsync(ReportFilterDto filter)
        {
            var orderBy = BuildOrderBy(filter.SortBy, filter.SortDir);

            var sql = $@"
                SELECT 
                    e.employee_name   AS EmployeeName,
                    d.department_name AS DepartmentName,
                    s.spending_date   AS SpendingDate,
                    s.value           AS Value
                FROM spendings s
                INNER JOIN employees   e ON s.employee_id   = e.employee_id
                INNER JOIN departments d ON e.department_id = d.department_id
                WHERE 
                    YEAR(s.spending_date) BETWEEN 2020 AND YEAR(CURDATE())
                    AND (@Year  IS NULL OR YEAR(s.spending_date)  = @Year)
                    AND (@Month IS NULL OR MONTH(s.spending_date) = @Month)
                    AND (@MinValue IS NULL OR s.value >= @MinValue)
                    AND (@MaxValue IS NULL OR s.value <= @MaxValue)
                ORDER BY {orderBy}";

            using var conn = _db.CreateConnection();
            return await conn.QueryAsync<SpendingReportRow>(sql, new
            {
                filter.Year,
                filter.Month,
                filter.MinValue,
                filter.MaxValue
            });
        }

        /// <summary>Builds a safe ORDER BY clause from user input using a whitelist.</summary>
        private static string BuildOrderBy(string? sortBy, string? sortDir)
        {
            var col = (sortBy ?? "spendingDate").ToLower() switch
            {
                "employeename"   => "e.employee_name",
                "departmentname" => "d.department_name",
                "spendingdate"   => "s.spending_date",
                "value"          => "s.value",
                _                => "s.spending_date"
            };
            var dir = sortDir?.ToLower() == "desc" ? "DESC" : "ASC";
            return $"{col} {dir}, s.spending_id ASC";
        }
    }
}
