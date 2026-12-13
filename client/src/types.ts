export type ProjectStatus = 'Planning' | 'Active' | 'On Hold' | 'Completed';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export const PROJECT_STATUSES: ProjectStatus[] = ['Planning', 'Active', 'On Hold', 'Completed'];
export const TASK_STATUSES: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

export interface Client {
  _id: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  address: string;
  projectCount?: number;
  createdAt: string;
}

export interface ClientRef {
  _id: string;
  name: string;
  email: string;
  company: string;
}

export interface TaskStats {
  total: number;
  pending: number;
  inProgress: number;
  completed: number;
  completion: number;
}

export interface Project {
  _id: string;
  title: string;
  description: string;
  client: ClientRef | null;
  startDate: string;
  deadline: string;
  status: ProjectStatus;
  stats: TaskStats;
  createdAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  project: { _id: string; title: string };
  dueDate: string | null;
  status: TaskStatus;
  createdAt: string;
}

export interface ProjectDetail extends Project {
  tasks: Task[];
}

export interface DashboardData {
  totalClients: number;
  totalProjects: number;
  activeProjects: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  recentProjects: Project[];
}

export interface ClientInput {
  name: string;
  email: string;
  company: string;
  phone: string;
  address: string;
}

export interface ProjectInput {
  title: string;
  description: string;
  client: string;
  startDate: string;
  deadline: string;
  status: ProjectStatus;
}

export interface TaskInput {
  title: string;
  description: string;
  project: string;
  dueDate: string | null;
  status: TaskStatus;
}
