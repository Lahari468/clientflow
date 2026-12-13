import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import routes from './routes/index.js';
import mcpRouter from './mcp/router.js';
import { isMcpConfigured } from './mcp/auth.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1); // Render terminates TLS in front of the app
// Exact-match allow-list. Trailing slashes are stripped because browsers send Origin without one.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);
if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_ORIGIN) {
  console.warn('[cors] CLIENT_ORIGIN is not set: a separately hosted frontend (e.g. Vercel) will be blocked by CORS.');
}
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Health check (used by Render and for quick manual checks). No secrets are exposed.
app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    database: dbUp ? 'connected' : 'disconnected',
    mcp: isMcpConfigured() ? 'enabled' : 'disabled (MCP_API_TOKEN not set)',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.use('/api', routes); // REST API used by the React frontend
app.use('/mcp', mcpRouter); // Remote MCP endpoint (Streamable HTTP, bearer-token protected)

// Optionally serve the built React app so UI + API + MCP are ONE deployable service
const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api(\/|$)|mcp(\/|$)|health$).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
} else {
  app.get('/', (req, res) =>
    res.json({ name: 'ClientFlow API', health: '/health', rest: '/api', mcp: 'POST /mcp (Bearer token required)' })
  );
}

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;

try {
  await connectDB();
  app.listen(port, () => {
    console.log(`ClientFlow listening on port ${port}`);
    console.log(`  REST API : /api   Health: /health`);
    console.log(`  MCP      : /mcp   (${isMcpConfigured() ? 'enabled' : 'DISABLED - set MCP_API_TOKEN'})`);
  });
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
