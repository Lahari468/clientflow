import crypto from 'node:crypto';

const sha = (v) => crypto.createHash('sha256').update(v).digest();
const MIN_TOKEN_LENGTH = 16;

// Tiny in-memory limiter for FAILED attempts (per IP) to slow down token guessing.
const failures = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 20;

function tooManyFailures(ip) {
  const rec = failures.get(ip);
  if (!rec) return false;
  if (Date.now() - rec.first > WINDOW_MS) {
    failures.delete(ip);
    return false;
  }
  return rec.count >= MAX_FAILURES;
}

function recordFailure(ip) {
  const rec = failures.get(ip);
  if (!rec || Date.now() - rec.first > WINDOW_MS) failures.set(ip, { first: Date.now(), count: 1 });
  else rec.count += 1;
}

export function isMcpConfigured() {
  return (process.env.MCP_API_TOKEN || '').trim().length >= MIN_TOKEN_LENGTH;
}

// Requires "Authorization: Bearer <MCP_API_TOKEN>" (or "X-API-Key: <token>").
// The endpoint stays closed unless a sufficiently long token is configured.
export function mcpAuth(req, res, next) {
  if (!isMcpConfigured()) {
    return res.status(503).json({
      error: `MCP endpoint disabled: set MCP_API_TOKEN (at least ${MIN_TOKEN_LENGTH} characters) in the server environment.`,
    });
  }
  if (tooManyFailures(req.ip)) {
    return res.status(429).json({ error: 'Too many failed authentication attempts. Try again later.' });
  }
  const bearer = (req.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
  const supplied = (bearer && bearer[1].trim()) || (req.get('x-api-key') || '').trim();
  const ok = crypto.timingSafeEqual(sha(supplied), sha(process.env.MCP_API_TOKEN.trim()));
  if (!ok) {
    recordFailure(req.ip);
    res.set('WWW-Authenticate', 'Bearer realm="clientflow-mcp"');
    return res.status(401).json({ error: 'Unauthorized: missing or invalid API token.' });
  }
  next();
}
