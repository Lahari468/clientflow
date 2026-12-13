import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, CalendarDays, CheckSquare, Mail, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../api';
import { useFetch } from '../lib/useFetch';
import { fmtDate } from '../lib/utils';
import type { Task, TaskStatus } from '../types';
import ProjectFormModal from '../components/ProjectFormModal';
import TaskFormModal from '../components/TaskFormModal';
import TaskTable from '../components/TaskTable';
import { Button, Card, ConfirmDialog, EmptyState, ErrorBanner, PageLoader, ProgressBar, StatusBadge } from '../components/ui';

export default function ProjectDetails() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: project, loading, error, reload } = useFetch(() => api.projects.get(id), [id]);

  const [editingProject, setEditingProject] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [taskModal, setTaskModal] = useState<Task | 'new' | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [actionError, setActionError] = useState('');

  async function changeStatus(task: Task, status: TaskStatus) {
    setActionError('');
    try {
      await api.tasks.setStatus(task._id, status);
      reload();
    } catch (e) {
      setActionError(getErrorMessage(e));
    }
  }

  if (loading && !project) return <PageLoader label="Loading project…" />;
  if (error && !project) {
    return (
      <>
        <Link to="/projects" className="mb-4 inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline"><ArrowLeft className="h-4 w-4" /> Back to projects</Link>
        <ErrorBanner message={error} onRetry={reload} />
      </>
    );
  }
  if (!project) return null;

  const { stats } = project;

  return (
    <>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-indigo-600">
        <ArrowLeft className="h-4 w-4" /> Back to projects
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{project.title}</h1>
            <StatusBadge status={project.status} />
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{project.description || 'No description provided.'}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" onClick={() => setEditingProject(true)}><Pencil className="h-4 w-4" /> Edit</Button>
          <Button variant="secondary" className="text-red-600 hover:bg-red-50" onClick={() => setDeletingProject(true)}><Trash2 className="h-4 w-4" /> Delete</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm font-medium text-slate-500">Client</p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-slate-400" />{project.client?.company || project.client?.name || 'Unknown client'}</div>
            {project.client && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-slate-400" />{project.client.name} · {project.client.email}</div>}
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-slate-500">Timeline</p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" />Starts {fmtDate(project.startDate)}</div>
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" />Deadline {fmtDate(project.deadline)}</div>
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-slate-500">Completion</p>
          <ProgressBar value={stats.completion} className="mt-4" />
          <p className="mt-3 text-xs text-slate-500">
            {stats.completed} completed · {stats.inProgress} in progress · {stats.pending} pending
          </p>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Tasks <span className="ml-1 text-sm font-normal text-slate-500">({stats.total})</span></h2>
          <Button onClick={() => setTaskModal('new')}><Plus className="h-4 w-4" /> Add task</Button>
        </div>
        {actionError && <div className="p-4"><ErrorBanner message={actionError} /></div>}
        {project.tasks.length === 0 ? (
          <EmptyState icon={<CheckSquare className="h-6 w-6" />} title="No tasks yet" description="Break this project into tasks to track progress." action={<Button onClick={() => setTaskModal('new')}><Plus className="h-4 w-4" /> Add task</Button>} />
        ) : (
          <TaskTable tasks={project.tasks} onEdit={setTaskModal} onDelete={setDeletingTask} onStatusChange={changeStatus} />
        )}
      </Card>

      {editingProject && <ProjectFormModal project={project} onClose={() => setEditingProject(false)} onSaved={() => { setEditingProject(false); reload(); }} />}
      {taskModal && (
        <TaskFormModal
          task={taskModal === 'new' ? null : taskModal}
          projects={[{ _id: project._id, title: project.title }]}
          defaultProjectId={project._id}
          lockProject
          onClose={() => setTaskModal(null)}
          onSaved={() => { setTaskModal(null); reload(); }}
        />
      )}
      {deletingTask && (
        <ConfirmDialog
          title="Delete task?"
          message={`"${deletingTask.title}" will be permanently deleted.`}
          onCancel={() => setDeletingTask(null)}
          onConfirm={async () => { await api.tasks.remove(deletingTask._id); setDeletingTask(null); reload(); }}
        />
      )}
      {deletingProject && (
        <ConfirmDialog
          title="Delete project?"
          message={`This permanently deletes "${project.title}" and its ${stats.total} task${stats.total === 1 ? '' : 's'}. This cannot be undone.`}
          onCancel={() => setDeletingProject(false)}
          onConfirm={async () => { await api.projects.remove(project._id); navigate('/projects'); }}
        />
      )}
    </>
  );
}
