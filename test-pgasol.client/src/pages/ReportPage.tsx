import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { SpendingReportRow } from '@/types';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  FileBarChart2, Download, Loader2, FileSpreadsheet,
  FileText, Filter, X, ChevronUp, ChevronDown, ChevronsUpDown,
} from 'lucide-react';
import { cn, formatCurrency, formatDate, getMonthName } from '@/lib/utils';

type SortKey = 'employeeName' | 'departmentName' | 'spendingDate' | 'value';
type SortDir = 'asc' | 'desc';

const currentYear = new Date().getFullYear();
const years  = Array.from({ length: currentYear - 2019 }, (_, i) => 2020 + i);
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const MAX_VALUE = 10_000_000;

export function ReportPage() {
  const [year,     setYear]     = useState<string>('all');
  const [month,    setMonth]    = useState<string>('all');
  const [minVal,   setMinVal]   = useState<number>(0);
  const [maxVal,   setMaxVal]   = useState<number>(MAX_VALUE);
  const [minInput, setMinInput] = useState('0');
  const [maxInput, setMaxInput] = useState(String(MAX_VALUE));
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('spendingDate');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const params = {
    year:     year  !== 'all' ? year  : undefined,
    month:    month !== 'all' ? month : undefined,
    minValue: minVal > 0        ? minVal : undefined,
    maxValue: maxVal < MAX_VALUE ? maxVal : undefined,
  };

  const activeFilterCount = [
    year  !== 'all',
    month !== 'all',
    minVal > 0,
    maxVal < MAX_VALUE,
  ].filter(Boolean).length;

  const { data: rows = [], isLoading, refetch } = useQuery<SpendingReportRow[]>({
    queryKey: ['report', params],
    queryFn: async () => (await api.get('/reports', { params })).data,
  });

  // Client-side sort — instant, no extra API call
  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'employeeName':   cmp = a.employeeName.localeCompare(b.employeeName); break;
        case 'departmentName': cmp = a.departmentName.localeCompare(b.departmentName); break;
        case 'spendingDate':   cmp = a.spendingDate.localeCompare(b.spendingDate); break;
        case 'value':          cmp = a.value - b.value; break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir]);

  const totalValue = rows.reduce((sum, r) => sum + r.value, 0);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ChevronsUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === 'asc'
      ? <ChevronUp className="w-3 h-3 ml-1 text-primary" />
      : <ChevronDown className="w-3 h-3 ml-1 text-primary" />;
  };

  const handleSliderChange = (values: number[]) => {
    setMinVal(values[0]);
    setMaxVal(values[1]);
    setMinInput(String(values[0]));
    setMaxInput(String(values[1]));
  };

  const handleExport = async (format: 'excel' | 'pdf') => {
    setExporting(format);
    try {
      const res = await api.get('/reports/export', {
        // Pass both filter params AND current sort so exported file matches table
        params: { format, ...params, sortBy: sortKey, sortDir },
        responseType: 'blob',
      });
      const url  = URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `spending-report.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(null);
    }
  };

  const resetFilters = () => {
    setYear('all'); setMonth('all');
    setMinVal(0);   setMaxVal(MAX_VALUE);
    setMinInput('0'); setMaxInput(String(MAX_VALUE));
  };

  const applyAndClose = () => {
    refetch();
    setFilterOpen(false);
  };

  return (
    <AppLayout>
      {/* Page header (sticky) */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border/50 -mx-6 px-6 py-4 mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileBarChart2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Spending Report</h1>
              <p className="text-muted-foreground text-sm">Report from 2020 and forward</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter popover button */}
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <Button id="btn-open-filter" variant="outline" className="gap-2 relative">
                  <Filter className="w-4 h-4" />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>

              <PopoverContent className="w-80 p-0" align="end" sideOffset={8}>
                {/* Popover header */}
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5" /> Filters
                  </p>
                  <button
                    onClick={() => setFilterOpen(false)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Popover body */}
                <div className="p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Year */}
                    <div className="space-y-1.5 col-span-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">Year</Label>
                      <Select value={year} onValueChange={setYear}>
                        <SelectTrigger id="filter-year" className="h-9 text-sm w-full">
                          <SelectValue placeholder="All years" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All years</SelectItem>
                          {years.map((y) => (
                            <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Month */}
                    <div className="space-y-1.5 col-span-1">
                      <Label className="text-xs text-muted-foreground uppercase tracking-wider">Month</Label>
                      <Select value={month} onValueChange={setMonth}>
                        <SelectTrigger id="filter-month" className="h-9 text-sm w-full">
                          <SelectValue placeholder="All months" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All months</SelectItem>
                          {months.map((m) => (
                            <SelectItem key={m} value={String(m)}>{getMonthName(m)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Separator />

                  {/* Value range */}
                  <div className="space-y-3">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider">Value Range (IDR)</Label>
                    <Slider
                      id="filter-slider"
                      min={0}
                      max={MAX_VALUE}
                      step={100000}
                      value={[minVal, maxVal]}
                      onValueChange={handleSliderChange}
                      className="py-1"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Min</Label>
                        <Input
                          id="filter-min"
                          type="number"
                          min={0}
                          max={maxVal}
                          value={minInput}
                          onChange={(e) => {
                            setMinInput(e.target.value);
                            const v = Number(e.target.value);
                            if (!isNaN(v) && v >= 0 && v <= maxVal) setMinVal(v);
                          }}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Max</Label>
                        <Input
                          id="filter-max"
                          type="number"
                          min={minVal}
                          max={MAX_VALUE}
                          value={maxInput}
                          onChange={(e) => {
                            setMaxInput(e.target.value);
                            const v = Number(e.target.value);
                            if (!isNaN(v) && v >= minVal) setMaxVal(v);
                          }}
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground text-center">
                      {formatCurrency(minVal)} — {formatCurrency(maxVal)}
                    </p>
                  </div>
                </div>

                {/* Popover footer */}
                <div className="flex gap-2 px-4 pb-4">
                  <Button id="btn-apply-filter" className="flex-1 h-9 text-sm" onClick={applyAndClose}>
                    Apply Filters
                  </Button>
                  <Button variant="outline" className="h-9 text-sm px-3" onClick={resetFilters} title="Reset filters">
                    Reset
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            {/* Export buttons */}
            <Button
              id="btn-export-excel"
              variant="outline"
              className="gap-2 border-emerald-500/30 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
              onClick={() => handleExport('excel')}
              disabled={!!exporting || rows.length === 0}
            >
              {exporting === 'excel'
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <FileSpreadsheet className="w-4 h-4" />}
              Export Excel
            </Button>

            <Button
              id="btn-export-pdf"
              variant="outline"
              className="gap-2 border-red-500/30 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
              onClick={() => handleExport('pdf')}
              disabled={!!exporting || rows.length === 0}
            >
              {exporting === 'pdf'
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <FileText className="w-4 h-4" />}
              Export PDF
            </Button>
          </div>
        </div>
      </div>{/* end sticky header */}

      {/* Active filter badges */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap mb-4">
          <span className="text-xs text-muted-foreground">Active filters:</span>
          {year !== 'all' && (
            <Badge variant="secondary" className="gap-1 text-xs cursor-pointer" onClick={() => setYear('all')}>
              Year: {year} <X className="w-2.5 h-2.5" />
            </Badge>
          )}
          {month !== 'all' && (
            <Badge variant="secondary" className="gap-1 text-xs cursor-pointer" onClick={() => setMonth('all')}>
              Month: {getMonthName(Number(month))} <X className="w-2.5 h-2.5" />
            </Badge>
          )}
          {(minVal > 0 || maxVal < MAX_VALUE) && (
            <Badge variant="secondary" className="gap-1 text-xs cursor-pointer" onClick={() => { setMinVal(0); setMaxVal(MAX_VALUE); setMinInput('0'); setMaxInput(String(MAX_VALUE)); }}>
              Value: {formatCurrency(minVal)} – {formatCurrency(maxVal)} <X className="w-2.5 h-2.5" />
            </Badge>
          )}
          <button onClick={resetFilters} className="text-xs text-muted-foreground hover:text-destructive transition-colors ml-1">
            Clear all
          </button>
        </div>
      )}

      {/* Results summary */}
      <div className="flex items-center gap-3 flex-wrap mb-4">
        <Badge variant="secondary" className="gap-1 text-xs">
          <span className="text-muted-foreground">Records:</span>
          <span className="font-bold">{rows.length}</span>
        </Badge>
        <Badge variant="secondary" className="gap-1 text-xs">
          <span className="text-muted-foreground">Total:</span>
          <span className="font-bold">{formatCurrency(totalValue)}</span>
        </Badge>
      </div>

      {/* Table */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Report Data</CardTitle>
          <CardDescription className="text-xs">Preview Data Based on Filter</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : rows.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Download className="w-8 h-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No data matches the selected filters.</p>
              <button onClick={() => setFilterOpen(true)} className="mt-2 text-xs text-primary hover:underline">
                Adjust filters
              </button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead
                    className="pl-6 text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('employeeName')}
                  >
                    <span className={cn('inline-flex items-center', sortKey === 'employeeName' && 'text-primary')}>
                      Employee <SortIcon col="employeeName" />
                    </span>
                  </TableHead>
                  <TableHead
                    className="text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('departmentName')}
                  >
                    <span className={cn('inline-flex items-center', sortKey === 'departmentName' && 'text-primary')}>
                      Department <SortIcon col="departmentName" />
                    </span>
                  </TableHead>
                  <TableHead
                    className="text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('spendingDate')}
                  >
                    <span className={cn('inline-flex items-center', sortKey === 'spendingDate' && 'text-primary')}>
                      Date <SortIcon col="spendingDate" />
                    </span>
                  </TableHead>
                  <TableHead
                    className="pr-6 text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-foreground transition-colors text-right"
                    onClick={() => handleSort('value')}
                  >
                    <span className={cn('inline-flex items-center justify-end w-full', sortKey === 'value' && 'text-primary')}>
                      Value (IDR) <SortIcon col="value" />
                    </span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRows.map((row, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="pl-6 font-medium">{row.employeeName}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs font-normal">{row.departmentName}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">{formatDate(row.spendingDate)}</TableCell>
                    <TableCell className="pr-6 text-right font-semibold tabular-nums">{formatCurrency(row.value)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  );
}
