import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { api, getErrorMessage } from '../api';
import { useFetch } from '../lib/useFetch';
import { toInputDate } from '../lib/utils';
import { PROJECT_STATUSES } from '../types';
import type { Project, ProjectInput, ProjectStatus } from '../types';
import { Button, ErrorBanner, Field, Modal, inputClass } from './ui';

interface Props {
  project: Project | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function ProjectFormModal({ project, onClose, onSaved }: Props) {
  const { data: clients, loading, error: loadError } = useFetch(() => api.clients.list());
  const [form, setForm] = useState<ProjectInput>({
    title: project?.title ?? '',
    description: project?.description ?? '',
    client: project?.client?._id ?? '',
    startDate: toInputDate(project?.startDate),
    deadline: toInputDate(project?.deadline),
    status: project?.status ?? 'Planning',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof ProjectInput) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (project) await api.projects.update(project._id, form);
      else await api.projects.create(form);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  const noClients = !loading && !loadError && (clients?.length ?? 0) === 0;

  return (
    <Modal title={project ? 'Edit project' : 'New project'} onClose={onClose}>
      {loadError && <ErrorBanner message={loadError} />}
      {noClients ? (
        <p className="text-sm text-slate-600">
          You need at least one client before creating a project. Add a client first, then come back.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <Field label="Project title">
            <input className={inputClass} value={form.title} onChange={set('title')} required maxLength={120} placeholder="Website redesign" />
          </Field>
          <Field label="Client">
            <select className={inputClass} value={form.client} onChange={set('client')} required disabled={loading}>
              <option value="">{loading ? 'Loading clients…' : 'Select a client'}</option>
              {clients?.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.company ? `${c.company} — ${c.name}` : c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Description">
            <textarea className={inputClass} rows={3} value={form.description} onChange={set('description')} maxLength={2000} placeholder="What is this project about?" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date">
              <input className={inputClass} type="date" value={form.startDate} onChange={set('startDate')} required />
            </Field>
            <Field label="Deadline">
              <input className={inputClass} type="date" value={form.deadline} min={form.startDate || undefined} onChange={set('deadline')} required />
            </Field>
          </div>
          <Field label="Status">
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))}
            >
              {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={loading}>{project ? 'Save changes' : 'Create project'}</Button>
          </div>
        </form>
      )}
      {noClients && (
        <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>
      )}
    </Modal>
  );
}
