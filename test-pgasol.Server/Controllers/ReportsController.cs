using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using test_pgasol.Server.Models.DTOs;
using test_pgasol.Server.Repositories;
using test_pgasol.Server.Services;

namespace test_pgasol.Server.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReportsController : ControllerBase
    {
        private readonly ISpendingRepository _spendingRepo;
        private readonly IExportService _exportService;

        public ReportsController(ISpendingRepository spendingRepo, IExportService exportService)
        {
            _spendingRepo = spendingRepo;
            _exportService = exportService;
        }

        /// <summary>Get spending report data with optional filters and sort.</summary>
        [HttpGet]
        public async Task<IActionResult> GetReport(
            [FromQuery] int? year,
            [FromQuery] int? month,
            [FromQuery] decimal? minValue,
            [FromQuery] decimal? maxValue,
            [FromQuery] string? sortBy  = "spendingDate",
            [FromQuery] string? sortDir = "asc")
        {
            var filter = new ReportFilterDto
            {
                Year     = year,
                Month    = month,
                MinValue = minValue,
                MaxValue = maxValue,
                SortBy   = sortBy,
                SortDir  = sortDir
            };

            var rows = await _spendingRepo.GetReportAsync(filter);
            return Ok(rows);
        }

        /// <summary>Export spending report as Excel or PDF. format = "excel" | "pdf"</summary>
        [HttpGet("export")]
        public async Task<IActionResult> Export(
            [FromQuery] string format,
            [FromQuery] int? year,
            [FromQuery] int? month,
            [FromQuery] decimal? minValue,
            [FromQuery] decimal? maxValue,
            [FromQuery] string? sortBy  = "spendingDate",
            [FromQuery] string? sortDir = "asc")
        {
            var filter = new ReportFilterDto
            {
                Year     = year,
                Month    = month,
                MinValue = minValue,
                MaxValue = maxValue,
                SortBy   = sortBy,
                SortDir  = sortDir
            };

            var rows = await _spendingRepo.GetReportAsync(filter);

            if (format?.ToLower() == "excel")
            {
                var bytes = _exportService.GenerateExcel(rows);
                var fileName = $"spending-report-{DateTime.Now:yyyyMMdd-HHmmss}.xlsx";
                return File(bytes,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    fileName);
            }
            else if (format?.ToLower() == "pdf")
            {
                var bytes = _exportService.GeneratePdf(rows);
                var fileName = $"spending-report-{DateTime.Now:yyyyMMdd-HHmmss}.pdf";
                return File(bytes, "application/pdf", fileName);
            }

            return BadRequest(new { message = "Invalid format. Use 'excel' or 'pdf'." });
        }
    }
}
