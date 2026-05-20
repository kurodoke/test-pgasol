using ClosedXML.Excel;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;
using test_pgasol.Server.Models;

namespace test_pgasol.Server.Services
{
    public interface IExportService
    {
        byte[] GenerateExcel(IEnumerable<SpendingReportRow> rows);
        byte[] GeneratePdf(IEnumerable<SpendingReportRow> rows);
    }

    public class ExportService : IExportService
    {
        public ExportService()
        {
            // Set QuestPDF community license (free for non-commercial)
            QuestPDF.Settings.License = LicenseType.Community;
        }

        public byte[] GenerateExcel(IEnumerable<SpendingReportRow> rows)
        {
            using var workbook = new XLWorkbook();
            var sheet = workbook.Worksheets.Add("Spending Report");

            // Header row
            sheet.Cell(1, 1).Value = "Employee Name";
            sheet.Cell(1, 2).Value = "Department";
            sheet.Cell(1, 3).Value = "Date";
            sheet.Cell(1, 4).Value = "Value (IDR)";

            var headerRow = sheet.Row(1);
            headerRow.Style.Font.Bold = true;
            headerRow.Style.Fill.BackgroundColor = XLColor.FromHtml("#1e40af");
            headerRow.Style.Font.FontColor = XLColor.White;
            headerRow.Style.Alignment.Horizontal = XLAlignmentHorizontalValues.Center;

            // Data rows
            int rowNum = 2;
            foreach (var r in rows)
            {
                sheet.Cell(rowNum, 1).Value = r.EmployeeName;
                sheet.Cell(rowNum, 2).Value = r.DepartmentName;
                sheet.Cell(rowNum, 3).Value = r.SpendingDate.ToString("yyyy-MM-dd");
                sheet.Cell(rowNum, 4).Value = r.Value;
                sheet.Cell(rowNum, 4).Style.NumberFormat.Format = "#,##0.00";

                if (rowNum % 2 == 0)
                    sheet.Row(rowNum).Style.Fill.BackgroundColor = XLColor.FromHtml("#f0f9ff");

                rowNum++;
            }

            // Auto-fit columns
            sheet.Columns().AdjustToContents();

            // Add border to table range
            if (rowNum > 2)
            {
                var tableRange = sheet.Range(1, 1, rowNum - 1, 4);
                tableRange.Style.Border.OutsideBorder = XLBorderStyleValues.Thin;
                tableRange.Style.Border.InsideBorder  = XLBorderStyleValues.Hair;
            }

            using var stream = new MemoryStream();
            workbook.SaveAs(stream);
            return stream.ToArray();
        }

        public byte[] GeneratePdf(IEnumerable<SpendingReportRow> rows)
        {
            var rowList = rows.ToList();

            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4.Landscape());
                    page.Margin(30);

                    page.Header().Column(col =>
                    {
                        col.Item().Text("PGAS Solution — Spending Report")
                            .FontSize(16).Bold().FontColor(Colors.Blue.Darken3);
                        col.Item().Text($"Generated: {DateTime.Now:yyyy-MM-dd HH:mm}")
                            .FontSize(9).FontColor(Colors.Grey.Darken1);
                        col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Colors.Blue.Darken3);
                    });

                    page.Content().PaddingTop(10).Table(table =>
                    {
                        // Define columns
                        table.ColumnsDefinition(cols =>
                        {
                            cols.RelativeColumn(3); // Employee Name
                            cols.RelativeColumn(2); // Department
                            cols.RelativeColumn(2); // Date
                            cols.RelativeColumn(2); // Value
                        });

                        // Table header
                        static IContainer HeaderCell(IContainer c) =>
                            c.Background(Colors.Blue.Darken3).Padding(6);

                        table.Header(header =>
                        {
                            header.Cell().Element(HeaderCell).Text("Employee Name")
                                .Bold().FontColor(Colors.White).FontSize(10);
                            header.Cell().Element(HeaderCell).Text("Department")
                                .Bold().FontColor(Colors.White).FontSize(10);
                            header.Cell().Element(HeaderCell).Text("Date")
                                .Bold().FontColor(Colors.White).FontSize(10);
                            header.Cell().Element(HeaderCell).Text("Value (IDR)")
                                .Bold().FontColor(Colors.White).FontSize(10).AlignRight();
                        });

                        // Table rows
                        for (int i = 0; i < rowList.Count; i++)
                        {
                            var r = rowList[i];
                            var bgColor = i % 2 == 0 ? Colors.White : Colors.Blue.Lighten5;

                            IContainer DataCell(IContainer c) =>
                                c.Background(bgColor).BorderBottom(0.5f).BorderColor(Colors.Grey.Lighten2).Padding(5);

                            table.Cell().Element(DataCell).Text(r.EmployeeName).FontSize(9);
                            table.Cell().Element(DataCell).Text(r.DepartmentName).FontSize(9);
                            table.Cell().Element(DataCell).Text(r.SpendingDate.ToString("yyyy-MM-dd")).FontSize(9);
                            table.Cell().Element(DataCell).Text(r.Value.ToString("N2")).FontSize(9).AlignRight();
                        }
                    });

                    page.Footer().AlignCenter()
                        .Text(t =>
                        {
                            t.Span("Page ").FontSize(9).FontColor(Colors.Grey.Darken1);
                            t.CurrentPageNumber().FontSize(9).FontColor(Colors.Grey.Darken1);
                            t.Span(" of ").FontSize(9).FontColor(Colors.Grey.Darken1);
                            t.TotalPages().FontSize(9).FontColor(Colors.Grey.Darken1);
                        });
                });
            });

            return document.GeneratePdf();
        }
    }
}
