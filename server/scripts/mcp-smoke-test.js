// End-to-end test of the REMOTE MCP endpoint against a RUNNING server and the real database.
// Usage:  npm run test:mcp
// Optional env: MCP_URL (default http://localhost:5000/mcp), API_URL (default http://localhost:5000/api), MCP_API_TOKEN
import 'dotenv/config';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const MCP_URL = process.env.MCP_URL || `http://localhost:${process.env.PORT || 5000}/mcp`;
const API_URL = process.env.API_URL || MCP_URL.replace(/\/mcp$/, '/api');
const TOKEN = process.env.MCP_API_TOKEN;
if (!TOKEN) {
  console.error('MCP_API_TOKEN is not set (put it in server/.env or the environment).');
  process.exit(1);
}

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed += 1; console.log(`  PASS  ${name}`); }
  else { failed += 1; console.log(`  FAIL  ${name} ${extra}`); }
}

const rest = async (method, path, body) => {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
};

const textOf = (r) => (r.content || []).map((c) => c.text || '').join('\n');
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const stamp = Date.now();
let clientId;

async function main() {
  console.log(`MCP endpoint: ${MCP_URL}\nREST API:     ${API_URL}\n`);

  console.log('Authentication');
  const noAuth = await fetch(MCP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  check('request without token -> 401', noAuth.status === 401, `(got ${noAuth.status})`);
  const badAuth = await fetch(MCP_URL, { method: 'POST', headers: { Authorization: 'Bearer wrong-token', 'Content-Type': 'application/json' }, body: '{}' });
  check('request with wrong token -> 401', badAuth.status === 401, `(got ${badAuth.status})`);

  const mcp = new Client({ name: 'clientflow-smoke-test', version: '1.0.0' });
  await mcp.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), { requestInit: { headers: { Authorization: `Bearer ${TOKEN}` } } })
  );
  const call = (name, args) => mcp.callTool({ name, arguments: args });

  console.log('\nTool discovery');
  const { tools } = await mcp.listTools();
  const names = tools.map((t) => t.name).sort();
  const expected = ['create_client', 'create_project', 'create_task', 'get_project_details', 'list_clients', 'list_projects', 'update_task'];
  check('all 7 tools exposed', JSON.stringify(names) === JSON.stringify(expected), `(got ${names.join(', ')})`);

  console.log('\ncreate_client');
  const email = `mcp-test-${stamp}@example.com`;
  const c = await call('create_client', { name: 'MCP Test Client', email, company: 'MCP Test Co', phone: '+1 555 0100' });
  clientId = c.structuredContent?.client?._id;
  check('returns a client id', !c.isError && !!clientId, textOf(c));
  const restClient = await rest('GET', `/clients/${clientId}`);
  check('client saved in MongoDB (visible via REST/frontend)', restClient.status === 200 && restClient.data.email === email);
  const dup = await call('create_client', { name: 'Dup', email });
  check('duplicate email rejected', dup.isError === true, textOf(dup));

  console.log('\nlist_clients');
  const lc = await call('list_clients', { search: 'MCP Test Co' });
  check('finds the new client by search', !lc.isError && lc.structuredContent.clients.some((x) => x._id === clientId));

  console.log('\ncreate_project');
  const p = await call('create_project', {
    title: `MCP Test Project ${stamp}`, client_id: clientId, description: 'Created via MCP',
    start_date: day(0), deadline: day(14), status: 'Active',
  });
  const projectId = p.structuredContent?.project?._id;
  check('returns a project id', !p.isError && !!projectId, textOf(p));
  const restProject = await rest('GET', `/projects/${projectId}`);
  check('project saved and linked to client', restProject.status === 200 && restProject.data.client?._id === clientId);
  const badClient = await call('create_project', { title: 'x', client_id: '0123456789abcdef01234567', start_date: day(0), deadline: day(1) });
  check('nonexistent client rejected', badClient.isError === true, textOf(badClient));
  const badDates = await call('create_project', { title: 'x', client_id: clientId, start_date: day(5), deadline: day(1) });
  check('deadline before start rejected', badDates.isError === true, textOf(badDates));
  let zodRejected = false;
  try { const r = await call('create_client', { name: 'Bad', email: 'not-an-email' }); zodRejected = r.isError === true; } catch { zodRejected = true; }
  check('Zod rejects invalid email', zodRejected);

  console.log('\nlist_projects');
  const lp = await call('list_projects', { client_id: clientId });
  check('lists the new project', !lp.isError && lp.structuredContent.projects.some((x) => x._id === projectId));

  console.log('\ncreate_task');
  const t1 = await call('create_task', { project_id: projectId, title: 'Task one', due_date: day(3) });
  const t2 = await call('create_task', { project_id: projectId, title: 'Task two', status: 'In Progress' });
  const t1Id = t1.structuredContent?.task?._id;
  const t2Id = t2.structuredContent?.task?._id;
  check('two tasks created', !!t1Id && !!t2Id, textOf(t1) + textOf(t2));
  const restTasks = await rest('GET', `/tasks?project=${projectId}`);
  check('tasks saved in MongoDB (visible via REST/frontend)', restTasks.data.length === 2);
  const badProject = await call('create_task', { project_id: '0123456789abcdef01234567', title: 'x' });
  check('nonexistent project rejected', badProject.isError === true);

  console.log('\nupdate_task');
  const u = await call('update_task', { task_id: t1Id, status: 'Completed' });
  check('status updated and project progress reported', !u.isError && u.structuredContent.projectStats.completion === 50, textOf(u));
  const empty = await call('update_task', { task_id: t1Id });
  check('update with no fields rejected', empty.isError === true);

  console.log('\nget_project_details');
  const d = await call('get_project_details', { project_id: projectId });
  check('returns both tasks with 50% completion', !d.isError && d.structuredContent.project.tasks.length === 2 && d.structuredContent.project.stats.completion === 50, textOf(d));

  console.log('\nFrontend (REST) change -> MCP read');
  await rest('PATCH', `/tasks/${t2Id}/status`, { status: 'Completed' });
  const d2 = await call('get_project_details', { project_id: projectId });
  check('MCP sees task completed in the UI: 100%', d2.structuredContent.project.stats.completion === 100, textOf(d2));
  await rest('PUT', `/clients/${clientId}`, { name: 'Renamed In UI', email, company: 'MCP Test Co', phone: '', address: '' });
  const lc2 = await call('list_clients', { search: email });
  check('MCP sees client edit made in the UI', lc2.structuredContent.clients[0]?.name === 'Renamed In UI');

  await mcp.close();
}

main()
  .catch((err) => { failed += 1; console.error('\nUnexpected error:', err); })
  .finally(async () => {
    if (clientId) {
      const r = await rest('DELETE', `/clients/${clientId}`).catch(() => null);
      console.log(`\nCleanup: ${r?.status === 200 ? 'test data deleted' : 'could not delete test client ' + clientId}`);
    }
    console.log(`\n${passed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
  });
