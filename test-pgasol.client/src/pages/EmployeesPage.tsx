import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Employee, Department } from '@/types';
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
import { Users, Plus, Pencil, Trash2, Loader2, Search } from 'lucide-react';

const emptyForm = { employeeName: '', departmentId: '' };

export function EmployeesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Employee | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);

  const { data: employees = [], isLoading } = useQuery<Employee[]>({
    queryKey: ['employees', search],
    queryFn: async () => (await api.get('/employees', { params: { search: search || undefined } })).data,
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => (await api.get('/departments')).data,
  });

  const createMutation = useMutation({
    mutationFn: (data: { employeeName: string; departmentId: number }) => api.post('/employees', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['spendings'] });
      qc.invalidateQueries({ queryKey: ['combined'] });
      qc.invalidateQueries({ queryKey: ['employees-count'] });
      closeForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: { employeeName: string; departmentId: number }) =>
      api.put(`/employees/${editTarget!.employeeId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['spendings'] });
      qc.invalidateQueries({ queryKey: ['combined'] });
      closeForm();
    },
    onError: (err: { response?: { status: number } }) => {
      if (err.response?.status === 403) setAccessDenied(true);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/employees/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['spendings'] });
      qc.invalidateQueries({ queryKey: ['combined'] });
      qc.invalidateQueries({ queryKey: ['employees-count'] });
      qc.invalidateQueries({ queryKey: ['report'] });
      setDeleteTarget(null);
    },
    onError: (err: { response?: { status: number } }) => {
      if (err.response?.status === 403) { setDeleteTarget(null); setAccessDenied(true); }
    },
  });

  const openCreate = () => { setEditTarget(null); setForm(emptyForm); setFormOpen(true); };
  const openEdit   = (e: Employee) => { setEditTarget(e); setForm({ employeeName: e.employeeName, departmentId: String(e.departmentId) }); setFormOpen(true); };
  const closeForm  = () => { setFormOpen(false); setForm(emptyForm); setEditTarget(null); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { employeeName: form.employeeName, departmentId: Number(form.departmentId) };
    editTarget ? updateMutation.mutate(payload) : createMutation.mutate(payload);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <AppLayout>
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border/50 -mx-6 px-6 py-4 mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Employees</h1>
              <p className="text-muted-foreground text-sm">Manage employee records</p>
            </div>
          </div>
          <Button id="btn-add-employee" onClick={openCreate} className="gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Add Employee
          </Button>
        </div>
      </div>

      {accessDenied && <div className="mb-4"><AccessDeniedAlert onDismiss={() => setAccessDenied(false)} /></div>}

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Employee List</CardTitle>
              <CardDescription className="text-xs">{employees.length} total employees</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="employee-search"
                placeholder="Search employees..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="pl-6 text-xs uppercase tracking-wider font-semibold">ID</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider font-semibold">Employee Name</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider font-semibold">Department</TableHead>
                  <TableHead className="pr-6 text-xs uppercase tracking-wider font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground text-sm">No employees found.</TableCell></TableRow>
                ) : (
                  employees.map((emp) => (
                    <TableRow key={emp.employeeId} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="pl-6">
                        <Badge variant="outline" className="text-xs font-mono">#{emp.employeeId}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{emp.employeeName}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs font-normal">{emp.departmentName}</Badge>
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button id={`btn-edit-emp-${emp.employeeId}`} variant="outline" size="sm" onClick={() => openEdit(emp)} className="h-8 gap-1.5">
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </Button>
                          <Button id={`btn-delete-emp-${emp.employeeId}`} variant="outline" size="sm" onClick={() => setDeleteTarget(emp)} className="h-8 gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30">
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
            <DialogTitle>{editTarget ? 'Edit Employee' : 'Add Employee'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="employeeName">Employee Name</Label>
              <Input
                id="employeeName"
                value={form.employeeName}
                onChange={(e) => setForm((f) => ({ ...f, employeeName: e.target.value }))}
                placeholder="e.g. John Doe"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="departmentId">Department</Label>
              <Select
                value={form.departmentId}
                onValueChange={(v) => setForm((f) => ({ ...f, departmentId: v }))}
                required
              >
                <SelectTrigger id="departmentId">
                  <SelectValue placeholder="Select department..." />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.departmentId} value={String(d.departmentId)}>
                      {d.departmentName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={closeForm} disabled={isPending}>Cancel</Button>
              <Button type="submit" disabled={isPending || !form.departmentId}>
                {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editTarget ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Employee"
        description={`Are you sure you want to delete "${deleteTarget?.employeeName}"?`}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.employeeId)}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
