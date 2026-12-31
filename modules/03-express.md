# 03 — Express.js

Express is a web framework running on Node. It supplies routing, middleware composition and HTTP request/response helpers.

## First server

```bash
npm init -y
npm pkg set type=module
npm install express@5
```

```js
import express from 'express';
const app = express();

app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(3000, () => console.log('Server running'));
```

Save as server.js and run node server.js. express.json parses JSON request bodies matching the content type; it does not automatically validate their content.

## Request and response

| Express property | Example |
|---|---|
| req.params.id | /tasks/:id with /tasks/42 |
| req.query.status | /tasks?status=done |
| req.body | Parsed JSON body |
| req.get('Authorization') | Authorization header |
| res.status(201).json(data) | Set status and return JSON |
| res.sendStatus(204) | Send status with no content for 204 |

Treat everything from req as untrusted input.

## Middleware

A middleware function receives req, res and next. It can inspect or modify the request, send a response, or pass control using next().

```js
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(req.method, req.path, res.statusCode, Date.now() - start);
  });
  next();
});
```

Middleware runs in registration order. Forgetting both next() and a response leaves requests hanging. Calling next() after sending a response can create duplicate responses.

- Application middleware: app.use(...)
- Router middleware: router.use(...)
- Built-ins: express.json(), express.urlencoded(), express.static()
- Third-party: cors, helmet, cookie-parser
- Error middleware: (err, req, res, next)

## Router

```js
// routes/tasks.js
import { Router } from 'express';
const router = Router();
router.get('/', (req, res) => res.json([]));
router.get('/:id', (req, res) => res.json({ id: req.params.id }));
export default router;
```

```js
// server.js (after creating app)
import taskRouter from './routes/tasks.js';
app.use('/api/tasks', taskRouter);
```

Mounting adds the common prefix. Keep literal paths such as /stats above broad /:id routes when they could overlap.

## Error and 404 middleware

```js
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err.message);
  res.status(500).json({ error: 'Internal server error' });
});
```

Express 5 automatically forwards rejected promises from returned async route handlers. In Express 4, catch rejection and call next(err) (or use a wrapper). Errors from detached background work still need explicit handling.

## Request lifecycle

1. Parser and global middleware.
2. Router match by method and path.
3. Route middleware (validation, authorization).
4. Controller sends response or delegates error.
5. Error middleware formats failures.

## Interview recall

1. app.use vs app.get? app.use mounts middleware independent of HTTP method; app.get registers a GET handler (with path).
2. Middleware vs controller? Middleware handles pipeline concerns; controllers represent endpoint-specific handling.
3. Why use Router? Modular route registration and common prefixes.
4. What is next()? Advances the pipeline; next(err) seeks error handlers.
5. Why place error handling last? Errors flow forward through registered middleware.

## Practice

- Add GET /api/users/:id, GET /api/users?role=admin and POST /api/users.
- Add request timing middleware.
- Write a fake auth middleware that rejects requests without a header (learning exercise, not production authentication).
- Verify unknown routes return 404 and errors return structured responses.
