import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import type { SpendingReportRow } from '@/types';
import { AppLayout } from '@/components/layout/AppLayout';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Search, Loader2, LayoutDashboard, Users } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export function DashboardPage() {
  const [search, setSearch] = useState('');
  const { role } = useAuthStore();

  const { data: rows = [], isLoading } = useQuery<SpendingReportRow[]>({
    queryKey: ['combined', search],
    queryFn: async () => {
      const res = await api.get('/spendings/combined', { params: { search: search || undefined } });
      return res.data;
    },
  });

  // Fetch total employee count for the stats card
  const { data: employeeCount = 0 } = useQuery<number>({
    queryKey: ['employees-count'],
    queryFn: async () => {
      const res = await api.get('/employees');
      return (res.data as unknown[]).length;
    },
  });

  // Show only the 10 most recent records in the table (sorted by date DESC)
  const displayedRows = [...rows]
    .sort((a, b) => b.spendingDate.localeCompare(a.spendingDate))
    .slice(0, 10);

  const totalValue = rows.reduce((sum, r) => sum + r.value, 0);

  return (
    <AppLayout>
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <LayoutDashboard className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground text-sm">Combined spending overview</p>
          </div>
        </div>
        <Badge variant="outline" className="text-xs px-3 py-1">
          Logged in as <span className="font-bold ml-1">{role}</span>
        </Badge>
      </div>

      {/* Stats card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card className="border-border/50">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Records</p>
            <p className="text-2xl font-bold text-foreground">{rows.length}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Spending</p>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalValue)}</p>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Employees</p>
              <p className="text-2xl font-bold text-foreground">{employeeCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Spending Records</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Top 10 Recent Spending Records
              </CardDescription>
            </div>
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="dashboard-search"
                placeholder="Search by employee or department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : rows.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground text-sm">
              No records found.
            </div>
          ) : (
            <div className="rounded-b-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="font-semibold text-xs uppercase tracking-wider pl-6">Employee</TableHead>
                    <TableHead className="font-semibold text-xs uppercase tracking-wider">Department</TableHead>
                    <TableHead className="font-semibold text-xs uppercase tracking-wider">Date</TableHead>
                    <TableHead className="font-semibold text-xs uppercase tracking-wider text-right pr-6">Value (IDR)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayedRows.map((row, idx) => (
                    <TableRow key={idx} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="font-medium pl-6">{row.employeeName}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs font-normal">
                          {row.departmentName}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(row.spendingDate)}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums pr-6">
                        {formatCurrency(row.value)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  );
}
