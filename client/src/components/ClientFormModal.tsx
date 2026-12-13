import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { api, getErrorMessage } from '../api';
import type { Client, ClientInput } from '../types';
import { Button, ErrorBanner, Field, Modal, inputClass } from './ui';

interface Props {
  client: Client | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function ClientFormModal({ client, onClose, onSaved }: Props) {
  const [form, setForm] = useState<ClientInput>({
    name: client?.name ?? '',
    email: client?.email ?? '',
    company: client?.company ?? '',
    phone: client?.phone ?? '',
    address: client?.address ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof ClientInput) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (client) await api.clients.update(client._id, form);
      else await api.clients.create(form);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={client ? 'Edit client' : 'Add client'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorBanner message={error} />}
        <Field label="Contact name">
          <input className={inputClass} value={form.name} onChange={set('name')} required maxLength={100} placeholder="Jane Cooper" />
        </Field>
        <Field label="Email">
          <input className={inputClass} type="email" value={form.email} onChange={set('email')} required placeholder="jane@company.com" />
        </Field>
        <Field label="Company">
          <input className={inputClass} value={form.company} onChange={set('company')} maxLength={100} placeholder="Acme Inc." />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone">
            <input className={inputClass} value={form.phone} onChange={set('phone')} maxLength={30} placeholder="+1 555 000 0000" />
          </Field>
          <Field label="Address">
            <input className={inputClass} value={form.address} onChange={set('address')} maxLength={200} placeholder="City, Country" />
          </Field>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{client ? 'Save changes' : 'Add client'}</Button>
        </div>
      </form>
    </Modal>
  );
}
