import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Spending, Employee } from '@/types';
import { AppLayout } from '@/components/layout/AppLayout';
import { AccessDeniedAlert } from '@/components/shared/AccessDeniedAlert';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  CreditCard, Plus, Pencil, Trash2, Loader2,
  Search, Filter, X, ChevronUp, ChevronDown, ChevronsUpDown,
} from 'lucide-react';
import { cn, formatCurrency, formatDate } from '@/lib/utils';

type SortKey = 'spendingId' | 'employeeName' | 'spendingDate' | 'value';
type SortDir = 'asc' | 'desc';

const emptyForm = { employeeId: '', spendingDate: '', value: '' };
const MAX_VALUE = 10_000_000;

export function SpendingsPage() {
  const qc = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Spending | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Spending | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);

  // Search & filter state
  const [search, setSearch]     = useState('');
  const [minVal, setMinVal]     = useState<number>(0);
  const [maxVal, setMaxVal]     = useState<number>(MAX_VALUE);
  const [minInput, setMinInput] = useState('0');
  const [maxInput, setMaxInput] = useState(String(MAX_VALUE));
  const [filterOpen, setFilterOpen] = useState(false);

  // Sort state
  const [sortKey, setSortKey] = useState<SortKey>('spendingDate');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const { data: spendings = [], isLoading } = useQuery<Spending[]>({
    queryKey: ['spendings'],
    queryFn: async () => (await api.get('/spendings')).data,
  });

  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ['employees'],
    queryFn: async () => (await api.get('/employees')).data,
  });

  // Count active value-range filters
  const activeFilterCount = [minVal > 0, maxVal < MAX_VALUE].filter(Boolean).length;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...spendings]
      .filter((s) => {
        // Search by employee name OR spending ID
        const matchSearch = !q
          || s.employeeName.toLowerCase().includes(q)
          || String(s.spendingId).includes(q);
        // Value range filter
        const matchMin = minVal === 0    || s.value >= minVal;
        const matchMax = maxVal === MAX_VALUE || s.value <= maxVal;
        return matchSearch && matchMin && matchMax;
      })
      .sort((a, b) => {
        let cmp = 0;
        switch (sortKey) {
          case 'spendingId':   cmp = a.spendingId - b.spendingId; break;
          case 'employeeName': cmp = a.employeeName.localeCompare(b.employeeName); break;
          case 'spendingDate': cmp = a.spendingDate.localeCompare(b.spendingDate); break;
          case 'value':        cmp = a.value - b.value; break;
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [spendings, search, minVal, maxVal, sortKey, sortDir]);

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
    setMinVal(values[0]); setMaxVal(values[1]);
    setMinInput(String(values[0])); setMaxInput(String(values[1]));
  };

  const resetFilters = () => {
    setMinVal(0); setMaxVal(MAX_VALUE);
    setMinInput('0'); setMaxInput(String(MAX_VALUE));
  };

  // CRUD
  const createMutation = useMutation({
    mutationFn: (data: { employeeId: number; spendingDate: string; value: number }) =>
      api.post('/spendings', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spendings'] }); closeForm(); },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { employeeId: number; spendingDate: string; value: number }) =>
      api.put(`/spendings/${editTarget!.spendingId}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spendings'] }); closeForm(); },
    onError: (err: { response?: { status: number } }) => {
      if (err.response?.status === 403) setAccessDenied(true);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/spendings/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spendings'] }); setDeleteTarget(null); },
    onError: (err: { response?: { status: number } }) => {
      if (err.response?.status === 403) { setDeleteTarget(null); setAccessDenied(true); }
    },
  });

  const openCreate = () => { setEditTarget(null); setForm(emptyForm); setFormOpen(true); };
  const openEdit   = (s: Spending) => {
    setEditTarget(s);
    setForm({
      employeeId: String(s.employeeId),
      spendingDate: s.spendingDate.substring(0, 10),
      value: String(s.value),
    });
    setFormOpen(true);
  };
  const closeForm = () => { setFormOpen(false); setForm(emptyForm); setEditTarget(null); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      employeeId: Number(form.employeeId),
      spendingDate: form.spendingDate,
      value: Number(form.value),
    };
    editTarget ? updateMutation.mutate(payload) : createMutation.mutate(payload);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <AppLayout>
      {/* Sticky header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border/50 -mx-6 px-6 py-4 mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Spendings</h1>
              <p className="text-muted-foreground text-sm">Manage spending records</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter popover */}
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <Button id="btn-open-filter-spending" variant="outline" className="gap-2 relative">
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
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b">
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5" /> Filter by Value
                  </p>
                  <button onClick={() => setFilterOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {/* Body */}
                <div className="p-4 space-y-4">
                  <div className="space-y-3">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wider">Value Range (IDR)</Label>
                    <Slider
                      id="spending-filter-slider"
                      min={0} max={MAX_VALUE} step={100000}
                      value={[minVal, maxVal]}
                      onValueChange={handleSliderChange}
                      className="py-1"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Min</Label>
                        <Input
                          id="spending-filter-min"
                          type="number" min={0} max={maxVal} value={minInput}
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
                          id="spending-filter-max"
                          type="number" min={minVal} max={MAX_VALUE} value={maxInput}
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
                {/* Footer */}
                <div className="flex gap-2 px-4 pb-4">
                  <Button className="flex-1 h-9 text-sm" onClick={() => setFilterOpen(false)}>Apply</Button>
                  <Button variant="outline" className="h-9 text-sm px-3" onClick={resetFilters}>Reset</Button>
                </div>
              </PopoverContent>
            </Popover>

            <Button id="btn-add-spending" onClick={openCreate} className="gap-2 shadow-sm">
              <Plus className="w-4 h-4" /> Add Spending
            </Button>
          </div>
        </div>
      </div>

      {accessDenied && <div className="mb-4"><AccessDeniedAlert onDismiss={() => setAccessDenied(false)} /></div>}

      {/* Active filter chips */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap mb-4">
          <span className="text-xs text-muted-foreground">Active filters:</span>
          {(minVal > 0 || maxVal < MAX_VALUE) && (
            <Badge variant="secondary" className="gap-1 text-xs cursor-pointer" onClick={resetFilters}>
              Value: {formatCurrency(minVal)} – {formatCurrency(maxVal)} <X className="w-2.5 h-2.5" />
            </Badge>
          )}
          <button onClick={resetFilters} className="text-xs text-muted-foreground hover:text-destructive transition-colors ml-1">
            Clear all
          </button>
        </div>
      )}

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-base">Spending Records</CardTitle>
              <CardDescription className="text-xs">
                {filteredRows.length} of {spendings.length} records
              </CardDescription>
            </div>
            {/* Searchbar */}
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="spending-search"
                placeholder="Search by employee or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead
                    className="pl-6 text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('spendingId')}
                  >
                    <span className={cn('inline-flex items-center', sortKey === 'spendingId' && 'text-primary')}>
                      ID <SortIcon col="spendingId" />
                    </span>
                  </TableHead>
                  <TableHead
                    className="text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('employeeName')}
                  >
                    <span className={cn('inline-flex items-center', sortKey === 'employeeName' && 'text-primary')}>
                      Employee <SortIcon col="employeeName" />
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
                    className="text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-foreground transition-colors text-right"
                    onClick={() => handleSort('value')}
                  >
                    <span className={cn('inline-flex items-center justify-end w-full', sortKey === 'value' && 'text-primary')}>
                      Value (IDR) <SortIcon col="value" />
                    </span>
                  </TableHead>
                  <TableHead className="pr-6 text-xs uppercase tracking-wider font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground text-sm">
                      {search || activeFilterCount > 0
                        ? 'No records match the current search / filters.'
                        : 'No spending records found.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRows.map((s) => (
                    <TableRow key={s.spendingId} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="pl-6">
                        <Badge variant="outline" className="text-xs font-mono">#{s.spendingId}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{s.employeeName}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{formatDate(s.spendingDate)}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(s.value)}</TableCell>
                      <TableCell className="pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button id={`btn-edit-spending-${s.spendingId}`} variant="outline" size="sm" onClick={() => openEdit(s)} className="h-8 gap-1.5">
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </Button>
                          <Button
                            id={`btn-delete-spending-${s.spendingId}`}
                            variant="outline" size="sm"
                            onClick={() => setDeleteTarget(s)}
                            className="h-8 gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={(v) => !v && closeForm()}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editTarget ? 'Edit Spending' : 'Add Spending'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="spendingEmployee">Employee</Label>
              <Select value={form.employeeId} onValueChange={(v) => setForm((f) => ({ ...f, employeeId: v }))} required>
                <SelectTrigger id="spendingEmployee"><SelectValue placeholder="Select employee..." /></SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.employeeId} value={String(e.employeeId)}>
                      {e.employeeName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="spendingDate">Date</Label>
              <Input
                id="spendingDate" type="date"
                value={form.spendingDate}
                onChange={(e) => setForm((f) => ({ ...f, spendingDate: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="spendingValue">Value (IDR)</Label>
              <Input
                id="spendingValue" type="number" min="1" step="0.01"
                value={form.value}
                onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
                placeholder="e.g. 1500000"
                required
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={closeForm} disabled={isPending}>Cancel</Button>
              <Button type="submit" disabled={isPending || !form.employeeId}>
                {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editTarget ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Spending"
        description="Are you sure you want to delete this spending record?"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.spendingId)}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
