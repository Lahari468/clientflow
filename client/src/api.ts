import axios from 'axios';
import type {
  Client, ClientInput, DashboardData, Project, ProjectDetail, ProjectInput, Task, TaskInput, TaskStatus,
} from './types';

// Dev: '/api' (proxied by Vite). Production (Vercel): VITE_API_URL=https://<render-app>.onrender.com
function resolveBaseURL(): string {
  const raw = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

export const http = axios.create({ baseURL: resolveBaseURL(), timeout: 30000 });

export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (err.response?.data?.message) return String(err.response.data.message);
    if (!err.response) return 'Cannot reach the API. Check that the server is running (a free Render service can take about a minute to wake up), then try again.';
    return err.message;
  }
  return err instanceof Error ? err.message : 'Something went wrong';
}

export const api = {
  dashboard: () => http.get<DashboardData>('/dashboard').then((r) => r.data),

  clients: {
    list: () => http.get<Client[]>('/clients').then((r) => r.data),
    create: (d: ClientInput) => http.post<Client>('/clients', d).then((r) => r.data),
    update: (id: string, d: ClientInput) => http.put<Client>(`/clients/${id}`, d).then((r) => r.data),
    remove: (id: string) => http.delete(`/clients/${id}`).then((r) => r.data),
  },

  projects: {
    list: (params?: { status?: string; client?: string }) =>
      http.get<Project[]>('/projects', { params }).then((r) => r.data),
    get: (id: string) => http.get<ProjectDetail>(`/projects/${id}`).then((r) => r.data),
    create: (d: ProjectInput) => http.post<Project>('/projects', d).then((r) => r.data),
    update: (id: string, d: ProjectInput) => http.put<Project>(`/projects/${id}`, d).then((r) => r.data),
    remove: (id: string) => http.delete(`/projects/${id}`).then((r) => r.data),
  },

  tasks: {
    list: (params?: { project?: string; status?: string }) =>
      http.get<Task[]>('/tasks', { params }).then((r) => r.data),
    create: (d: TaskInput) => http.post<Task>('/tasks', d).then((r) => r.data),
    update: (id: string, d: TaskInput) => http.put<Task>(`/tasks/${id}`, d).then((r) => r.data),
    setStatus: (id: string, status: TaskStatus) =>
      http.patch<Task>(`/tasks/${id}/status`, { status }).then((r) => r.data),
    remove: (id: string) => http.delete(`/tasks/${id}`).then((r) => r.data),
  },
};
