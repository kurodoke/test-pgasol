namespace test_pgasol.Server.Models.DTOs
{
    // Auth
    public class LoginRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class LoginResponse
    {
        public string Token { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
    }

    // Department
    public class DepartmentDto
    {
        public string DepartmentName { get; set; } = string.Empty;
    }

    // Employee
    public class EmployeeDto
    {
        public string EmployeeName { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
    }

    // Spending
    public class SpendingDto
    {
        public int EmployeeId { get; set; }
        public DateTime SpendingDate { get; set; }
        public decimal Value { get; set; }
    }

    // Report filter
    public class ReportFilterDto
    {
        public int? Year { get; set; }
        public int? Month { get; set; }
        public decimal? MinValue { get; set; }
        public decimal? MaxValue { get; set; }
        /// <summary>Allowed: employeeName | departmentName | spendingDate | value</summary>
        public string? SortBy { get; set; }
        /// <summary>Allowed: asc | desc</summary>
        public string? SortDir { get; set; }
    }
}
