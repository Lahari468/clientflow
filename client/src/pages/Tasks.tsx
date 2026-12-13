import { useMemo, useState } from 'react';
import { CheckSquare, Plus, Search } from 'lucide-react';
import { api, getErrorMessage } from '../api';
import { useFetch } from '../lib/useFetch';
import { TASK_STATUSES } from '../types';
import type { Task, TaskStatus } from '../types';
import TaskFormModal from '../components/TaskFormModal';
import TaskTable from '../components/TaskTable';
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, PageHeader, PageLoader, inputClass } from '../components/ui';

export default function Tasks() {
  const [status, setStatus] = useState('');
  const [project, setProject] = useState('');
  const [search, setSearch] = useState('');
  const [taskModal, setTaskModal] = useState<Task | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useFetch(
    () => api.tasks.list({ status: status || undefined, project: project || undefined }),
    [status, project]
  );
  const { data: projects } = useFetch(() => api.projects.list());

  const tasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((t) => !q || t.title.toLowerCase().includes(q) || t.project.title.toLowerCase().includes(q));
  }, [data, search]);

  async function changeStatus(task: Task, s: TaskStatus) {
    setActionError('');
    try {
      await api.tasks.setStatus(task._id, s);
      reload();
    } catch (e) {
      setActionError(getErrorMessage(e));
    }
  }

  const addButton = <Button onClick={() => setTaskModal('new')}><Plus className="h-4 w-4" /> New task</Button>;
  const filtered = !!(status || project || search);

  return (
    <>
      <PageHeader title="Tasks" subtitle="Everything that needs doing, across all projects." action={addButton} />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row">
        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className={`${inputClass} pl-9`} placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={`${inputClass} lg:w-48`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className={`${inputClass} lg:w-64`} value={project} onChange={(e) => setProject(e.target.value)} aria-label="Filter by project">
          <option value="">All projects</option>
          {projects?.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
        </select>
      </div>

      {actionError && <div className="mb-4"><ErrorBanner message={actionError} /></div>}

      {loading && !data ? (
        <PageLoader label="Loading tasks…" />
      ) : error && !data ? (
        <ErrorBanner message={error} onRetry={reload} />
      ) : (
        <Card>
          {tasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-6 w-6" />}
              title={filtered ? 'No matching tasks' : 'No tasks yet'}
              description={filtered ? 'Try clearing your filters.' : 'Add a task to one of your projects.'}
              action={!filtered ? addButton : undefined}
            />
          ) : (
            <TaskTable tasks={tasks} showProject onEdit={setTaskModal} onDelete={setDeleting} onStatusChange={changeStatus} />
          )}
        </Card>
      )}

      {taskModal && (
        <TaskFormModal
          task={taskModal === 'new' ? null : taskModal}
          projects={projects ?? []}
          onClose={() => setTaskModal(null)}
          onSaved={() => { setTaskModal(null); reload(); }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete task?"
          message={`"${deleting.title}" will be permanently deleted.`}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => { await api.tasks.remove(deleting._id); setDeleting(null); reload(); }}
        />
      )}
    </>
  );
}
