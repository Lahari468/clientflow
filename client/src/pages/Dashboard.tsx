import { Link } from 'react-router-dom';
import { Activity, AlertCircle, CheckCircle2, Clock, FolderKanban, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { api } from '../api';
import { useFetch } from '../lib/useFetch';
import { fmtDate } from '../lib/utils';
import { Card, EmptyState, ErrorBanner, PageHeader, PageLoader, ProgressBar, StatusBadge } from '../components/ui';

function StatCard({ label, value, icon, tone }: { label: string; value: number; icon: ReactNode; tone: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>{icon}</div>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
    </Card>
  );
}

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(() => api.dashboard());

  if (loading && !data) return <PageLoader label="Loading dashboard…" />;
  if (error && !data) return <ErrorBanner message={error} onRetry={reload} />;
  if (!data) return null;

  const totalTasks = data.pendingTasks + data.inProgressTasks + data.completedTasks;
  const overall = totalTasks ? Math.round((data.completedTasks / totalTasks) * 100) : 0;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A live overview of your clients, projects and tasks." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total clients" value={data.totalClients} icon={<Users className="h-5 w-5" />} tone="bg-indigo-50 text-indigo-600" />
        <StatCard label="Total projects" value={data.totalProjects} icon={<FolderKanban className="h-5 w-5" />} tone="bg-violet-50 text-violet-600" />
        <StatCard label="Active projects" value={data.activeProjects} icon={<Activity className="h-5 w-5" />} tone="bg-sky-50 text-sky-600" />
        <StatCard label="Pending tasks" value={data.pendingTasks} icon={<Clock className="h-5 w-5" />} tone="bg-amber-50 text-amber-600" />
        <StatCard label="Completed tasks" value={data.completedTasks} icon={<CheckCircle2 className="h-5 w-5" />} tone="bg-emerald-50 text-emerald-600" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">Recent projects</h2>
            <Link to="/projects" className="text-sm font-medium text-indigo-600 hover:underline">View all</Link>
          </div>
          {data.recentProjects.length === 0 ? (
            <EmptyState title="No projects yet" description="Create your first project to see it here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Project</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Deadline</th>
                    <th className="min-w-[160px] px-5 py-3">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentProjects.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <Link to={`/projects/${p._id}`} className="font-medium text-slate-900 hover:text-indigo-600">{p.title}</Link>
                        <p className="text-xs text-slate-500">{p.client?.company || p.client?.name || 'Unknown client'}</p>
                      </td>
                      <td className="px-5 py-3.5"><StatusBadge status={p.status} /></td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{fmtDate(p.deadline)}</td>
                      <td className="px-5 py-3.5"><ProgressBar value={p.stats.completion} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold text-slate-900">Task overview</h2>
          <p className="mt-1 text-sm text-slate-500">Across all projects</p>
          <div className="mt-5"><ProgressBar value={overall} /></div>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-slate-600">Pending</dt><dd className="font-medium text-slate-900">{data.pendingTasks}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">In progress</dt><dd className="font-medium text-slate-900">{data.inProgressTasks}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Completed</dt><dd className="font-medium text-slate-900">{data.completedTasks}</dd></div>
          </dl>
          {data.overdueTasks > 0 && (
            <Link to="/tasks" className="mt-5 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100">
              <AlertCircle className="h-4 w-4" />
              {data.overdueTasks} overdue {data.overdueTasks === 1 ? 'task' : 'tasks'}
            </Link>
          )}
        </Card>
      </div>
    </>
  );
}
