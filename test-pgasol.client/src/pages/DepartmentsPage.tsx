import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Department } from '@/types';
import { AppLayout } from '@/components/layout/AppLayout';
import { AccessDeniedAlert } from '@/components/shared/AccessDeniedAlert';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Building2, Plus, Pencil, Trash2, Loader2, Search } from 'lucide-react';

const emptyForm = { departmentName: '' };

export function DepartmentsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Department | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);

  const { data: departments = [], isLoading } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: async () => (await api.get('/departments')).data,
  });

  const filtered = departments.filter((d) =>
    d.departmentName.toLowerCase().includes(search.toLowerCase())
  );

  const createMutation = useMutation({
    mutationFn: (data: typeof emptyForm) => api.post('/departments', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      closeForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: typeof emptyForm) => api.put(`/departments/${editTarget!.departmentId}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['combined'] });
      qc.invalidateQueries({ queryKey: ['report'] });
      closeForm();
    },
    onError: (err: { response?: { status: number } }) => {
      if (err.response?.status === 403) setAccessDenied(true);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/departments/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['departments'] });
      qc.invalidateQueries({ queryKey: ['employees'] });
      qc.invalidateQueries({ queryKey: ['spendings'] });
      qc.invalidateQueries({ queryKey: ['combined'] });
      qc.invalidateQueries({ queryKey: ['report'] });
      qc.invalidateQueries({ queryKey: ['employees-count'] });
      setDeleteTarget(null);
    },
    onError: (err: { response?: { status: number } }) => {
      if (err.response?.status === 403) { setDeleteTarget(null); setAccessDenied(true); }
    },
  });

  const openCreate = () => { setEditTarget(null); setForm(emptyForm); setFormOpen(true); };
  const openEdit   = (d: Department) => { setEditTarget(d); setForm({ departmentName: d.departmentName }); setFormOpen(true); };
  const closeForm  = () => { setFormOpen(false); setForm(emptyForm); setEditTarget(null); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    editTarget ? updateMutation.mutate(form) : createMutation.mutate(form);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <AppLayout>
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border/50 -mx-6 px-6 py-4 mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Departments</h1>
              <p className="text-muted-foreground text-sm">Manage department records</p>
            </div>
          </div>
          <Button id="btn-add-department" onClick={openCreate} className="gap-2 shadow-sm">
            <Plus className="w-4 h-4" /> Add Department
          </Button>
        </div>
      </div>

      {accessDenied && <div className="mb-4"><AccessDeniedAlert onDismiss={() => setAccessDenied(false)} /></div>}

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Department List</CardTitle>
              <CardDescription className="text-xs">{departments.length} total departments</CardDescription>
            </div>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="dept-search"
                placeholder="Search departments..."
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
                  <TableHead className="text-xs uppercase tracking-wider font-semibold">Department Name</TableHead>
                  <TableHead className="pr-6 text-xs uppercase tracking-wider font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground text-sm">No departments found.</TableCell></TableRow>
                ) : (
                  filtered.map((dept) => (
                    <TableRow key={dept.departmentId} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="pl-6">
                        <Badge variant="outline" className="text-xs font-mono">#{dept.departmentId}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{dept.departmentName}</TableCell>
                      <TableCell className="pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button id={`btn-edit-dept-${dept.departmentId}`} variant="outline" size="sm" onClick={() => openEdit(dept)} className="h-8 gap-1.5">
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </Button>
                          <Button id={`btn-delete-dept-${dept.departmentId}`} variant="outline" size="sm" onClick={() => setDeleteTarget(dept)} className="h-8 gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30">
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
            <DialogTitle>{editTarget ? 'Edit Department' : 'Add Department'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="departmentName">Department Name</Label>
              <Input
                id="departmentName"
                value={form.departmentName}
                onChange={(e) => setForm({ departmentName: e.target.value })}
                placeholder="e.g. Engineering"
                required
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={closeForm} disabled={isPending}>Cancel</Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editTarget ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Department"
        description={`Are you sure you want to delete "${deleteTarget?.departmentName}"? This cannot be undone.`}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.departmentId)}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}
