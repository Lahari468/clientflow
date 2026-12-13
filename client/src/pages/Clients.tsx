import { useMemo, useState } from 'react';
import { Mail, Pencil, Phone, Plus, Search, Trash2, Users } from 'lucide-react';
import { api } from '../api';
import { useFetch } from '../lib/useFetch';
import { initials } from '../lib/utils';
import type { Client } from '../types';
import ClientFormModal from '../components/ClientFormModal';
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, PageHeader, PageLoader, inputClass } from '../components/ui';

export default function Clients() {
  const { data, loading, error, reload } = useFetch(() => api.clients.list());
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Client | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Client | null>(null);

  const clients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((c) => !q || [c.name, c.email, c.company].some((v) => (v || '').toLowerCase().includes(q)));
  }, [data, search]);

  const addButton = (
    <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add client</Button>
  );

  return (
    <>
      <PageHeader title="Clients" subtitle="The people and companies you work with." action={addButton} />

      {loading && !data ? (
        <PageLoader label="Loading clients…" />
      ) : error && !data ? (
        <ErrorBanner message={error} onRetry={reload} />
      ) : (
        <Card>
          <div className="border-b border-slate-100 p-4">
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input className={`${inputClass} pl-9`} placeholder="Search by name, email or company" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {(data?.length ?? 0) === 0 ? (
            <EmptyState icon={<Users className="h-6 w-6" />} title="No clients yet" description="Add your first client to start creating projects." action={addButton} />
          ) : clients.length === 0 ? (
            <EmptyState title="No matches" description={`No clients match "${search}".`} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Client</th>
                    <th className="px-5 py-3">Company</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Projects</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clients.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">{initials(c.name)}</div>
                          <span className="font-medium text-slate-900">{c.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{c.company || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <div className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-slate-400" />{c.email}</div>
                        {c.phone && <div className="mt-1 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" />{c.phone}</div>}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{c.projectCount ?? 0}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button onClick={() => setEditing(c)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600" aria-label={`Edit ${c.name}`}><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => setDeleting(c)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {editing && (
        <ClientFormModal
          client={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete client?"
          message={`This permanently deletes ${deleting.name}${deleting.projectCount ? ` along with their ${deleting.projectCount} project${deleting.projectCount === 1 ? '' : 's'} and all related tasks` : ''}. This cannot be undone.`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => { await api.clients.remove(deleting._id); setDeleting(null); reload(); }}
        />
      )}
    </>
  );
}
