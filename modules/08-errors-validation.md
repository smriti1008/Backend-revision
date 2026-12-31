# 08 — Error Handling & Validation

The backend must handle bad requests, expected domain failures and unexpected errors predictably. Never rely on frontend validation alone.

## Validation layers

- Transport/body parser: valid JSON and payload limits.
- Schema validation: types, allowed keys, formats, ranges.
- Business rules: permissions, state transitions, inventory availability.
- Database constraints: uniqueness, required fields, atomic operations.

Example with Zod (install zod):

```js
import { z } from 'zod';

const createTask = z.object({
  title: z.string().trim().min(1).max(150),
  status: z.enum(['todo', 'doing', 'done']).default('todo')
}).strict();

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_BODY',
          message: 'Validation failed',
          details: result.error.issues.map(({ path, message }) => ({ path, message }))
        }
      });
    }
    req.validatedBody = result.data;
    next();
  };
}

router.post('/', validate(createTask), async (req, res) => {
  const task = await Task.create({
    ...req.validatedBody, owner: req.userId
  });
  res.status(201).json(task);
});
```

strict rejects unrecognized keys. Model only allowed input fields; do not mass assign req.body. Joi and express-validator are alternatives. Also validate route params and query strings; query values often arrive as strings.

## Custom errors and central middleware

```js
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message }
    });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'Malformed JSON' } });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'BODY_TOO_LARGE', message: 'Body too large' } });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: { code: 'CONFLICT', message: 'Resource already exists' } });
  }
  if (err.name === 'CastError' || err.name === 'ValidationError') {
    return res.status(400).json({ error: { code: 'INVALID_DATA', message: 'Invalid data' } });
  }
  console.error({ name: err.name, requestId: req.id });
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' }
  });
}
```

Expected errors are operational failures (bad input, not found, conflict). Unexpected programming errors should be logged internally, investigated and not disguised as user errors. Avoid leaking stack traces or internal queries.

```js
app.get('/tasks/:id', async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new AppError(404, 'NOT_FOUND', 'Task not found');
  res.json(task);
});
app.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'Route not found')));
app.use(errorHandler);
```

Express 5 forwards a rejected async handler promise. Express 4 needs next(err) explicitly. Set a maximum request size and bounded external call timeouts. Handle uncaught process-level failures by logging, shutting down gracefully and allowing the supervisor to restart; don't assume the process can safely continue after an unknown fatal exception.

## Interview recall

1. Why central error handling? Consistent status, format, logs and reduced duplication.
2. 400 vs 409? Invalid request vs collision with current resource state.
3. Why validate twice at API and database layers? Different protections and guarantees.
4. Why not return err.stack? It exposes internal implementation details.
5. What is a custom error? A structured expected error carrying a meaningful code/status.
6. Does catch without rethrow always fix errors? No; it may hide failures or leave requests hanging.

## Practice

- Write schemas for registration, task creation, task updates and list filters.
- Return 400 for bad JSON, 409 for duplicate email and 404 for missing tasks.
- Add a request ID to logs and error responses.
- Create tests ensuring that a 500 response never reveals stack traces or secrets.
