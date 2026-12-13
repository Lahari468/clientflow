import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarDays, FolderKanban, Plus, Search } from 'lucide-react';
import { api } from '../api';
import { useFetch } from '../lib/useFetch';
import { fmtDate } from '../lib/utils';
import { PROJECT_STATUSES } from '../types';
import ProjectFormModal from '../components/ProjectFormModal';
import { Button, Card, EmptyState, ErrorBanner, PageHeader, PageLoader, ProgressBar, StatusBadge, inputClass } from '../components/ui';

export default function Projects() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const { data, loading, error, reload } = useFetch(() => api.projects.list({ status: status || undefined }), [status]);

  const projects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((p) => !q || p.title.toLowerCase().includes(q) || (p.client?.company || p.client?.name || '').toLowerCase().includes(q));
  }, [data, search]);

  const addButton = <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New project</Button>;

  return (
    <>
      <PageHeader title="Projects" subtitle="Track every engagement from kickoff to delivery." action={addButton} />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className={`${inputClass} pl-9`} placeholder="Search projects" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={`${inputClass} sm:w-48`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {loading && !data ? (
        <PageLoader label="Loading projects…" />
      ) : error && !data ? (
        <ErrorBanner message={error} onRetry={reload} />
      ) : projects.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FolderKanban className="h-6 w-6" />}
            title={status || search ? 'No matching projects' : 'No projects yet'}
            description={status || search ? 'Try a different filter or search term.' : 'Create a project and assign it to a client.'}
            action={!status && !search ? addButton : undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <Link key={p._id} to={`/projects/${p._id}`} className="group">
              <Card className="h-full p-5 transition group-hover:border-indigo-300 group-hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-slate-900 group-hover:text-indigo-600">{p.title}</h3>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500">{p.description || 'No description'}</p>
                <div className="mt-4 space-y-1.5 text-sm text-slate-600">
                  <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-slate-400" />{p.client?.company || p.client?.name || 'Unknown client'}</div>
                  <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" />Due {fmtDate(p.deadline)}</div>
                </div>
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                    <span>{p.stats.completed} of {p.stats.total} tasks done</span>
                  </div>
                  <ProgressBar value={p.stats.completion} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {creating && <ProjectFormModal project={null} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); }} />}
    </>
  );
}
