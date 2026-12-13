import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { PROJECT_STATUSES } from '../models/Project.js';
import { TASK_STATUSES } from '../models/Task.js';
import * as clientService from '../services/clientService.js';
import * as projectService from '../services/projectService.js';
import * as taskService from '../services/taskService.js';
import { describeError } from '../middleware/errorHandler.js';
import { statsForProjects, emptyStats } from '../utils/stats.js';

// ---------- shared Zod building blocks ----------
const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'must be a 24-character id returned by another ClientFlow tool');

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'use the format YYYY-MM-DD')
  .refine((v) => {
    const d = new Date(v);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'not a real calendar date');

const limit = z.number().int().min(1).max(100).optional().describe('Maximum results to return (default 25, max 100)');

// ---------- result helpers ----------
const plain = (v) => JSON.parse(JSON.stringify(v)); // ObjectId/Date -> strings
const day = (v) => (v ? new Date(v).toISOString().slice(0, 10) : 'none');
const text = (t) => ({ type: 'text', text: t });

const ok = (summary, data) => ({ content: [text(summary)], structuredContent: plain(data) });

function fail(err) {
  const { message, unexpected } = describeError(err);
  if (unexpected) console.error('[mcp] tool error:', err);
  return { isError: true, content: [text(`Error: ${message}`)] };
}

// Wraps a tool body so any thrown error becomes a readable MCP error result
const tool = (fn) => async (args) => {
  try {
    return await fn(args);
  } catch (err) {
    return fail(err);
  }
};

const clientLine = (c) =>
  `- ${c.name} <${c.email}> | company: ${c.company || 'n/a'} | phone: ${c.phone || 'n/a'} | projects: ${c.projectCount ?? 0} | id: ${c._id}`;

const projectLine = (p) =>
  `- "${p.title}" [${p.status}] | client: ${p.client?.company || p.client?.name || 'unknown'} | ${day(p.startDate)} to ${day(p.deadline)} | tasks: ${p.stats.completed}/${p.stats.total} done (${p.stats.completion}%) | id: ${p._id}`;

const taskLine = (t) =>
  `- "${t.title}" [${t.status}] | due: ${day(t.dueDate)}${t.description ? ` | ${t.description}` : ''} | id: ${t._id}`;

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

export function createMcpServer() {
  const server = new McpServer({ name: 'clientflow', version: '1.0.0' });

  // ---------------- clients ----------------
  server.registerTool(
    'create_client',
    {
      title: 'Create client',
      description:
        'Create a new client in ClientFlow. Email must be unique. Returns the new client including its id, which is needed to create projects for them.',
      inputSchema: {
        name: z.string().trim().min(1).max(100).describe('Contact person name'),
        email: z.string().trim().email().describe('Unique contact email'),
        company: z.string().trim().max(100).optional().describe('Company name'),
        phone: z.string().trim().max(30).optional(),
        address: z.string().trim().max(200).optional(),
      },
      annotations: WRITE,
    },
    tool(async (args) => {
      const client = await clientService.createClient(args);
      return ok(`Created client "${client.name}".\n${clientLine(client)}`, { client });
    })
  );

  server.registerTool(
    'list_clients',
    {
      title: 'List clients',
      description:
        'List clients, newest first. Use search (name, email or company) to find a client and get the client id needed by create_project.',
      inputSchema: { search: z.string().trim().max(100).optional(), limit },
      annotations: READ_ONLY,
    },
    tool(async ({ search, limit: max }) => {
      const all = await clientService.listClients({ search });
      const clients = all.slice(0, max ?? 25);
      const head = `Found ${all.length} client(s)${all.length > clients.length ? `, showing ${clients.length}` : ''}.`;
      return ok(clients.length ? `${head}\n${clients.map(clientLine).join('\n')}` : `${head} No clients match.`, {
        total: all.length,
        clients,
      });
    })
  );

  // ---------------- projects ----------------
  server.registerTool(
    'create_project',
    {
      title: 'Create project',
      description:
        'Create a project for an EXISTING client. Call list_clients first to get client_id (create the client with create_client if needed). Dates use YYYY-MM-DD and the deadline must not be before the start date.',
      inputSchema: {
        title: z.string().trim().min(1).max(120),
        client_id: objectId.describe('Id of an existing client'),
        description: z.string().trim().max(2000).optional(),
        start_date: dateString,
        deadline: dateString,
        status: z.enum(PROJECT_STATUSES).optional().describe('Defaults to Planning'),
      },
      annotations: WRITE,
    },
    tool(async ({ title, client_id, description, start_date, deadline, status }) => {
      const project = await projectService.createProject({
        title,
        description,
        client: client_id,
        startDate: start_date,
        deadline,
        status,
      });
      return ok(`Created project "${project.title}".\n${projectLine(project)}`, { project });
    })
  );

  server.registerTool(
    'list_projects',
    {
      title: 'List projects',
      description:
        'List projects with their task progress. Optionally filter by status, client_id, or a text search on project title / client name.',
      inputSchema: {
        status: z.enum(PROJECT_STATUSES).optional(),
        client_id: objectId.optional(),
        search: z.string().trim().max(100).optional(),
        limit,
      },
      annotations: READ_ONLY,
    },
    tool(async ({ status, client_id, search, limit: max }) => {
      let all = await projectService.listProjects({ status, client: client_id });
      if (search) {
        const q = search.toLowerCase();
        all = all.filter((p) =>
          [p.title, p.client?.name, p.client?.company].some((v) => (v || '').toLowerCase().includes(q))
        );
      }
      const projects = all.slice(0, max ?? 25);
      const head = `Found ${all.length} project(s)${all.length > projects.length ? `, showing ${projects.length}` : ''}.`;
      return ok(projects.length ? `${head}\n${projects.map(projectLine).join('\n')}` : `${head} No projects match.`, {
        total: all.length,
        projects,
      });
    })
  );

  server.registerTool(
    'get_project_details',
    {
      title: 'Get project details',
      description:
        'Get one project with its client, dates, completion percentage and every task (with task ids for update_task).',
      inputSchema: { project_id: objectId },
      annotations: READ_ONLY,
    },
    tool(async ({ project_id }) => {
      const p = await projectService.getProject(project_id);
      const lines = [
        `Project: "${p.title}" [${p.status}]`,
        `Client: ${p.client ? `${p.client.name} <${p.client.email}> (${p.client.company || 'no company'})` : 'unknown'}`,
        `Dates: ${day(p.startDate)} to ${day(p.deadline)}`,
        `Description: ${p.description || 'none'}`,
        `Progress: ${p.stats.completion}% (${p.stats.completed} completed, ${p.stats.inProgress} in progress, ${p.stats.pending} pending, ${p.stats.total} total)`,
        `Id: ${p._id}`,
        p.tasks.length ? `Tasks:\n${p.tasks.map(taskLine).join('\n')}` : 'Tasks: none yet',
      ];
      return ok(lines.join('\n'), { project: p });
    })
  );

  // ---------------- tasks ----------------
  server.registerTool(
    'create_task',
    {
      title: 'Create task',
      description:
        'Create a task inside an EXISTING project. Call list_projects first to get project_id. Status defaults to Pending.',
      inputSchema: {
        project_id: objectId.describe('Id of an existing project'),
        title: z.string().trim().min(1).max(150),
        description: z.string().trim().max(1000).optional(),
        due_date: dateString.optional(),
        status: z.enum(TASK_STATUSES).optional(),
      },
      annotations: WRITE,
    },
    tool(async ({ project_id, title, description, due_date, status }) => {
      const task = await taskService.createTask({ project: project_id, title, description, dueDate: due_date, status });
      return ok(`Created task in "${task.project.title}".\n${taskLine(task)}`, { task });
    })
  );

  server.registerTool(
    'update_task',
    {
      title: 'Update task',
      description:
        'Update a task by id: change its status (Pending, In Progress, Completed), title, description or due date. Provide only the fields to change. Pass due_date as null to clear it. Get task ids from get_project_details.',
      inputSchema: {
        task_id: objectId,
        title: z.string().trim().min(1).max(150).optional(),
        description: z.string().trim().max(1000).optional(),
        due_date: dateString.nullable().optional().describe('YYYY-MM-DD, or null to clear'),
        status: z.enum(TASK_STATUSES).optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    tool(async ({ task_id, title, description, due_date, status }) => {
      const changes = { title, description, dueDate: due_date, status };
      if (Object.values(changes).every((v) => v === undefined)) {
        return fail(Object.assign(new Error('Provide at least one field to update (title, description, due_date or status).'), { status: 400 }));
      }
      const task = await taskService.updateTask(task_id, changes);
      const stats = (await statsForProjects([task.project._id])).get(String(task.project._id)) || emptyStats();
      return ok(
        `Updated task.\n${taskLine(task)}\nProject "${task.project.title}" is now ${stats.completion}% complete (${stats.completed}/${stats.total} tasks done).`,
        { task, projectStats: stats }
      );
    })
  );

  return server;
}
