import { Router } from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createMcpServer } from './server.js';
import { mcpAuth } from './auth.js';

const jsonRpcError = (code, message) => ({ jsonrpc: '2.0', error: { code, message }, id: null });

const router = Router();
router.use(mcpAuth);

// Stateless Streamable HTTP: a fresh server + transport per request (required for safe concurrent clients).
router.post('/', async (req, res) => {
  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  res.on('close', () => {
    transport.close();
    server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('[mcp] request error:', err);
    if (!res.headersSent) res.status(500).json(jsonRpcError(-32603, 'Internal server error'));
  }
});

// No server-initiated streams or sessions in stateless mode
const methodNotAllowed = (req, res) => {
  res.set('Allow', 'POST');
  res.status(405).json(jsonRpcError(-32000, 'Method not allowed. Use POST.'));
};
router.get('/', methodNotAllowed);
router.delete('/', methodNotAllowed);

export default router;
