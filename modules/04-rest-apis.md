# 04 — REST APIs

REST is an architectural style built around resources, representations, a uniform interface, stateless requests and other constraints. JSON over HTTP can be RESTful, but JSON alone does not make an API REST.

## Design endpoints

| Operation | Request | Typical success |
|---|---|---|
| Create task | POST /api/tasks | 201 |
| List tasks | GET /api/tasks | 200 |
| Read task | GET /api/tasks/:id | 200 |
| Replace task | PUT /api/tasks/:id | 200 or 204 |
| Partial update | PATCH /api/tasks/:id | 200 |
| Delete task | DELETE /api/tasks/:id | 204 |

Use resource nouns, consistent plural names, correct status codes and predictable responses. Use query strings for filters and pagination: /api/tasks?status=done&page=1. Version breaking public APIs deliberately, e.g. /api/v1/tasks.

## Runnable in-memory CRUD example

```js
import express from 'express';
import { randomUUID } from 'node:crypto';

const app = express();
app.use(express.json({ limit: '10kb' }));
const tasks = new Map();

app.get('/api/tasks', (req, res) => {
  res.json([...tasks.values()]);
});

app.get('/api/tasks/:id', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});

app.post('/api/tasks', (req, res) => {
  const title = req.body?.title;
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Valid title required' });
  }
  const task = { id: randomUUID(), title: title.trim(), done: false };
  tasks.set(task.id, task);
  res.status(201).location('/api/tasks/' + task.id).json(task);
});

app.patch('/api/tasks/:id', (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  const { title, done } = req.body ?? {};
  if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
    return res.status(400).json({ error: 'Invalid title' });
  }
  if (done !== undefined && typeof done !== 'boolean') {
    return res.status(400).json({ error: 'Invalid done flag' });
  }
  if (title !== undefined) task.title = title.trim();
  if (done !== undefined) task.done = done;
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  if (!tasks.delete(req.params.id)) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.sendStatus(204);
});

app.listen(3000);
```

Data is lost on restart. This is intentionally an unauthenticated learning server; connect a database and add access checks before building a multi-user service.

## Test in Postman or curl

```bash
curl -i -X POST http://localhost:3000/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Learn CRUD"}'

curl -i http://localhost:3000/api/tasks

# Replace TASK_ID with the returned id.
curl -i -X PATCH http://localhost:3000/api/tasks/TASK_ID \
  -H 'Content-Type: application/json' -d '{"done":true}'
curl -i -X DELETE http://localhost:3000/api/tasks/TASK_ID
```

In Postman, set method and URL, choose Body → raw → JSON, and check status and response. Use environment variables for base URL and test tokens.

## API contracts

Define request fields, returned structure, error format, authorization, status codes and limits before coding. Document with OpenAPI. Avoid changing field names unexpectedly. For expensive creation endpoints, consider idempotency keys with a stored result and request fingerprint.

## Interview recall

1. PUT vs PATCH? Replace the resource vs partial modification.
2. What makes REST stateless? Requests contain the information necessary to understand them; the server does not rely on per-client conversational state.
3. Why is DELETE idempotent? Repeating it leaves the resource absent even if later responses are 404.
4. When should POST return 201? After creating a resource.
5. Why paginate list endpoints? Bound response time, memory consumption and payload size.

## Practice

- Implement PUT, requiring complete title and done fields.
- Add filtering by done and validation for invalid query values.
- Write a Postman collection for 201, 200, 400 and 404.
- Make an API contract for BookMart: books, cart and orders.
