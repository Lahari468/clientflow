# ClientFlow

Client onboarding and project management for freelancers and small agencies.
React + Vite + TypeScript + Tailwind (client) · Node + Express + Mongoose (server) · MongoDB Atlas.
Runs as a demo workspace: no authentication, seeded sample data, no AI calls.

### Live deployment

- **Frontend:** [clientflow](https://clientflow-eta-five.vercel.app/)
- **Backend API:** [clientflow.onrender.com](https://clientflow-3cad.onrender.com)


## Structure
```
clientflow/
├── server/                      Express API (ESM)
│   ├── .env.example
│   └── src/
│       ├── index.js             app bootstrap
│       ├── seed.js              demo data
│       ├── config/db.js
│       ├── models/              Client, Project, Task
│       ├── controllers/         client, project, task, dashboard
│       ├── routes/index.js
│       ├── middleware/errorHandler.js
│       └── utils/               stats, helpers, asyncHandler, httpError
└── client/                      React app
    ├── .env.example
    └── src/
        ├── api.ts, types.ts, App.tsx, main.tsx
        ├── lib/                 utils, useFetch
        ├── components/          Layout, ui, forms, TaskTable
        └── pages/               Dashboard, Clients, Projects, ProjectDetails, Tasks
```

## MongoDB Atlas setup
1. Sign in at https://cloud.mongodb.com and create a free **M0** cluster.
2. **Database Access** → Add Database User → username + password (Read and write to any database). Avoid special characters in the password, or URL-encode them.
3. **Network Access** → Add IP Address → "Add current IP" (or `0.0.0.0/0` for a throwaway demo).
4. **Database** → Connect → Drivers → copy the `mongodb+srv://...` string.
5. Put it in `server/.env`, replacing `<username>`, `<password>` and keeping `/clientflow` as the database name.

## Run (VS Code terminal)
```bash
# Terminal 1 – API
cd server
npm install
cp .env.example .env        # then edit MONGODB_URI
npm run seed                # loads demo data (re-run any time to reset)
npm run dev                 # http://localhost:5000/api/health

# Terminal 2 – UI
cd client
npm install
npm run dev                 # http://localhost:5173
```
Windows PowerShell: use `copy .env.example .env`.

## REST API
| Method | Path | Notes |
|---|---|---|
| GET | /api/dashboard | live counts + 5 recent projects |
| GET/POST | /api/clients | `?search=` |
| GET/PUT/DELETE | /api/clients/:id | delete cascades to projects and tasks |
| GET/POST | /api/projects | `?status=&client=`; each project includes `stats` |
| GET/PUT/DELETE | /api/projects/:id | GET includes `tasks` and `stats`; delete cascades to tasks |
| GET/POST | /api/tasks | `?project=&status=` |
| GET/PUT/DELETE | /api/tasks/:id | |
| PATCH | /api/tasks/:id/status | body `{ "status": "Completed" }` |

Errors return `{ "message": "...", "errors"?: {field: message} }` with 400/404/409/500.
Project completion % = completed tasks / total tasks, computed from the database on every request.

## Test cases
**Setup**
1. `GET /api/health` returns `{status:"ok"}`.
2. `npm run seed` prints 5 clients, 7 projects, 31 tasks.

**Dashboard**
3. Counts match the seed data and update after creating/deleting records.
4. Recent projects list shows 5 newest with progress bars; rows link to details.

**Clients**
5. Create with valid data → appears in table.
6. Empty name or invalid email → error shown, nothing saved.
7. Duplicate email → "A record with this email already exists".
8. Edit changes persist after refresh.
9. Delete shows confirmation; confirming removes the client and their projects/tasks; cancelling does nothing.
10. Search filters by name, email, company; no match shows empty state.

**Projects**
11. Create requires an existing client; with zero clients the modal explains why.
12. Deadline before start date → rejected (UI min attribute and API validation).
13. Status filter and search work; cards show task progress.
14. Details page shows client, dates, tasks and completion %.
15. Edit project updates the page; delete cascades to tasks and returns to list.

**Tasks**
16. Create from Tasks page (pick project) and from Project Details (project locked).
17. Changing status via the dropdown persists and updates project completion %.
18. 1 of 4 tasks completed → 25%; all completed → 100%; no tasks → 0%.
19. Overdue, non-completed tasks are flagged red; dashboard shows overdue count.
20. Edit and delete (with confirmation) work.

**API / robustness**
21. `GET /api/clients/not-an-id` → 400 "Invalid id".
22. `GET /api/clients/<valid but missing id>` → 404.
23. `PATCH /api/tasks/:id/status` with `{"status":"Done"}` → 400.
24. Stop the API: the UI shows a connection error with "Try again".

---

# Remote MCP integration

ClientFlow exposes a remote MCP server at **`/mcp`** (Streamable HTTP, stateless) from the same Express service as the REST API.
Both use the same `server/src/services/*` business logic and the same MongoDB database, so MCP and the React UI always see the same records.

## What changed
- `server/src/services/{client,project,task}Service.js` – business logic extracted from controllers (REST behaviour unchanged).
- `server/src/controllers/*` – now thin wrappers around the services.
- `server/src/mcp/{server,router,auth}.js` – 7 Zod-validated tools, `/mcp` handler, bearer-token auth.
- `server/src/middleware/errorHandler.js` – adds `describeError` (shared by REST and MCP).
- `server/src/index.js` – mounts `/mcp`, adds `/health`, serves `client/dist` if built.
- `server/scripts/mcp-smoke-test.js` – end-to-end test using the official MCP client.
- `client/src/lib/useFetch.ts` – refetches on window focus.
- Root: `package.json`, `render.yaml`.

## Tools
`create_client`, `list_clients`, `create_project`, `list_projects`, `get_project_details`, `create_task`, `update_task`.
There are no delete tools and no raw database access.

## Security
- `/mcp` requires `Authorization: Bearer <MCP_API_TOKEN>`; it returns 503 until a token of 16+ characters is configured.
- Constant-time token comparison and a failed-attempt limiter (20 per 15 min per IP).
- The token is shared demo access to the demo workspace only. Database credentials never leave the server.
