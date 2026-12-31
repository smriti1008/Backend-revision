import express from 'express';
import { randomUUID } from 'node:crypto';

const statuses = new Set(['todo', 'doing', 'done']);

function validate(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  if (Object.keys(body).some(key => !['title', 'status'].includes(key))) return null;
  const result = {};
  if (!partial || 'title' in body) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 150) {
      return null;
    }
    result.title = body.title.trim();
  }
  if ('status' in body) {
    if (!statuses.has(body.status)) return null;
    result.status = body.status;
  } else if (!partial) {
    result.status = 'todo';
  }
  if (partial && Object.keys(result).length === 0) return null;
  return result;
}

export function createApp() {
  const app = express();
  const tasks = new Map();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));
  const error = (res, status, code, message) => res.status(status).json({ error: { code, message } });

  app.get('/health', (req, res) => res.json({ ok: true }));

  app.get('/api/tasks', (req, res) => {
    const { status } = req.query;
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    if ((status !== undefined && !statuses.has(status)) ||
        !Number.isInteger(page) || page < 1 || page > 1000 ||
        !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return error(res, 400, 'INVALID_QUERY', 'Invalid filter or pagination');
    }
    const all = [...tasks.values()].reverse().filter(t => status === undefined || t.status === status);
    res.json({ items: all.slice((page - 1) * limit, page * limit), pagination: { page, limit, total: all.length } });
  });

  app.post('/api/tasks', (req, res) => {
    const input = validate(req.body);
    if (!input) return error(res, 400, 'INVALID_BODY', 'Invalid task');
    const task = { id: randomUUID(), ...input, createdAt: new Date().toISOString() };
    tasks.set(task.id, task);
    res.status(201).location('/api/tasks/' + task.id).json(task);
  });

  app.get('/api/tasks/:id', (req, res) => {
    const task = tasks.get(req.params.id);
    if (!task) return error(res, 404, 'NOT_FOUND', 'Task not found');
    res.json(task);
  });

  app.patch('/api/tasks/:id', (req, res) => {
    const task = tasks.get(req.params.id);
    if (!task) return error(res, 404, 'NOT_FOUND', 'Task not found');
    const input = validate(req.body, true);
    if (!input) return error(res, 400, 'INVALID_BODY', 'Invalid task update');
    const updated = { ...task, ...input };
    tasks.set(task.id, updated);
    res.json(updated);
  });

  app.delete('/api/tasks/:id', (req, res) => {
    if (!tasks.delete(req.params.id)) return error(res, 404, 'NOT_FOUND', 'Task not found');
    res.sendStatus(204);
  });

  app.use((req, res) => error(res, 404, 'NOT_FOUND', 'Route not found'));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.parse.failed') return error(res, 400, 'INVALID_JSON', 'Malformed JSON');
    if (err.type === 'entity.too.large') return error(res, 413, 'BODY_TOO_LARGE', 'Body too large');
    console.error(err.name);
    error(res, 500, 'INTERNAL_ERROR', 'Unexpected error');
  });
  return app;
}
