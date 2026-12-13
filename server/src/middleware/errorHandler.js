export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Converts any thrown error into { status, message, errors?, unexpected? }.
// Used by both the REST error middleware and the MCP tool wrapper.
export function describeError(err) {
  if (err.name === 'ValidationError') {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return { status: 400, message: Object.values(errors)[0] || 'Validation failed', errors };
  }
  if (err.name === 'CastError') return { status: 400, message: `Invalid value for "${err.path}"` };
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    return { status: 409, message: `A record with this ${field} already exists` };
  }
  if (err.type === 'entity.parse.failed') return { status: 400, message: 'Request body is not valid JSON' };
  if (err.status) return { status: err.status, message: err.message };
  return { status: 500, message: 'Internal server error', unexpected: true };
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const { status, message, errors, unexpected } = describeError(err);
  if (unexpected) console.error(err);
  res.status(status).json(errors ? { message, errors } : { message });
}
