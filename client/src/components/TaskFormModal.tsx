import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { api, getErrorMessage } from '../api';
import { toInputDate } from '../lib/utils';
import { TASK_STATUSES } from '../types';
import type { Task, TaskInput, TaskStatus } from '../types';
import { Button, ErrorBanner, Field, Modal, inputClass } from './ui';

interface Props {
  task: Task | null;
  projects: { _id: string; title: string }[];
  defaultProjectId?: string;
  lockProject?: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function TaskFormModal({ task, projects, defaultProjectId, lockProject, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    project: task?.project._id ?? defaultProjectId ?? '',
    dueDate: toInputDate(task?.dueDate),
    status: (task?.status ?? 'Pending') as TaskStatus,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: 'title' | 'description' | 'project' | 'dueDate') =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const payload: TaskInput = { ...form, dueDate: form.dueDate || null };
    try {
      if (task) await api.tasks.update(task._id, payload);
      else await api.tasks.create(payload);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={task ? 'Edit task' : 'New task'} onClose={onClose}>
      {projects.length === 0 ? (
        <>
          <p className="text-sm text-slate-600">Create a project first, then you can add tasks to it.</p>
          <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <Field label="Task title">
            <input className={inputClass} value={form.title} onChange={set('title')} required maxLength={150} placeholder="Design homepage mockup" />
          </Field>
          <Field label="Project">
            <select className={inputClass} value={form.project} onChange={set('project')} required disabled={lockProject}>
              <option value="">Select a project</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Description">
            <textarea className={inputClass} rows={3} value={form.description} onChange={set('description')} maxLength={1000} placeholder="Optional details" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Due date">
              <input className={inputClass} type="date" value={form.dueDate} onChange={set('dueDate')} />
            </Field>
            <Field label="Status">
              <select
                className={inputClass}
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}
              >
                {TASK_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" loading={saving}>{task ? 'Save changes' : 'Add task'}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
