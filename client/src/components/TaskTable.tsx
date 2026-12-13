import { Pencil, Trash2 } from 'lucide-react';
import { fmtDate, isOverdue, cx } from '../lib/utils';
import { TASK_STATUSES } from '../types';
import type { Task, TaskStatus } from '../types';
import { Link } from 'react-router-dom';

interface Props {
  tasks: Task[];
  showProject?: boolean;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  onStatusChange: (t: Task, s: TaskStatus) => void;
}

const selectColors: Record<TaskStatus, string> = {
  Pending: 'bg-slate-100 text-slate-700 border-slate-200',
  'In Progress': 'bg-violet-50 text-violet-700 border-violet-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function TaskTable({ tasks, showProject, onEdit, onDelete, onStatusChange }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
          <tr>
            <th className="px-5 py-3">Task</th>
            {showProject && <th className="px-5 py-3">Project</th>}
            <th className="px-5 py-3">Due date</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map((t) => {
            const overdue = isOverdue(t.dueDate, t.status);
            return (
              <tr key={t._id} className="hover:bg-slate-50/60">
                <td className="max-w-xs px-5 py-3.5">
                  <p className={cx('font-medium', t.status === 'Completed' ? 'text-slate-400 line-through' : 'text-slate-900')}>{t.title}</p>
                  {t.description && <p className="mt-0.5 truncate text-xs text-slate-500">{t.description}</p>}
                </td>
                {showProject && (
                  <td className="px-5 py-3.5">
                    <Link to={`/projects/${t.project._id}`} className="text-indigo-600 hover:underline">{t.project.title}</Link>
                  </td>
                )}
                <td className={cx('whitespace-nowrap px-5 py-3.5', overdue ? 'font-medium text-red-600' : 'text-slate-600')}>
                  {fmtDate(t.dueDate)}
                  {overdue && <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs">Overdue</span>}
                </td>
                <td className="px-5 py-3.5">
                  <select
                    value={t.status}
                    onChange={(e) => onStatusChange(t, e.target.value as TaskStatus)}
                    aria-label={`Status for ${t.title}`}
                    className={cx('rounded-full border px-3 py-1 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30', selectColors[t.status])}
                  >
                    {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => onEdit(t)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600" aria-label="Edit task">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => onDelete(t)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete task">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
