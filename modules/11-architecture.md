# 11 — Backend Architecture

Architecture makes changes easier to reason about, test and maintain. Start with a modular monolith; split into independently deployable services only when requirements justify the complexity.

## MVC and layered architecture

Traditional MVC means Model (data/domain), View (presentation) and Controller (interaction handling). In a REST backend, the JSON response often replaces a server-rendered view.

```text
src/
  app.js
  server.js
  config/
    db.js
  routes/
    tasks.routes.js
  controllers/
    tasks.controller.js
  services/
    tasks.service.js
  models/
    task.model.js
  middleware/
    auth.js
    validate.js
    error.js
  utils/
    AppError.js
```

- Routes map HTTP methods and URLs to middleware/controllers.
- Controllers translate validated HTTP inputs into service calls and responses.
- Services implement business rules, authorization invariants and orchestration.
- Models describe persistence; repositories may abstract storage access when useful.
- Middleware handles reusable request-pipeline concerns.
- App composes components; server connects dependencies and starts listening.

```mermaid
flowchart LR
  R[Routes] --> M[Middleware]
  M --> C[Controller]
  C --> S[Service]
  S --> D[Model or repository]
  D --> DB[(Database)]
```

## Example: separate task creation

```js
// services/tasks.service.js
import { Task } from '../models/task.model.js';

export async function createTask(owner, input) {
  return Task.create({ owner, title: input.title, status: input.status });
}

// controllers/tasks.controller.js
import * as taskService from '../services/tasks.service.js';

export async function createTask(req, res) {
  const task = await taskService.createTask(req.userId, req.validatedBody);
  res.status(201).json(task);
}

// routes/tasks.routes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createTaskSchema } from '../schemas/task.schema.js';
import * as controller from '../controllers/tasks.controller.js';

const router = Router();
router.post('/', requireAuth, validate(createTaskSchema), controller.createTask);
export default router;
```

The service takes ordinary data, not req/res. That allows tests and future background workers to call the same logic. Use interfaces or dependency injection when substituting an external dependency improves testability. Avoid adding empty layers merely to follow a pattern.

## App vs server

```js
// app.js
export function createApp({ taskRouter }) {
  const app = express();
  app.use(express.json());
  app.use('/api/tasks', taskRouter);
  return app;
}

// server.js
await connectDB();
const app = createApp({ taskRouter });
app.listen(process.env.PORT ?? 3000);
```

Imports are assumed. Tests can create the application without starting the production listener or connecting a real production database. Separate configuration from source code. Close the HTTP server and database on shutdown.

## Modular boundaries for PR Mentor

```text
src/
  modules/
    auth/
    github/
    reviews/
    users/
  shared/
    config/
    middleware/
    errors/
  app.js
  server.js
```

GitHub module handles provider access, review module orchestrates review jobs and persistence, and auth module handles user identity. Keep provider-specific APIs behind adapters. Validate LLM output at the boundary and maintain review status independently of HTTP connections.

## Interview recall

1. Why separate controllers and services? HTTP concerns and reusable business logic evolve separately.
2. What is MVC? A pattern separating model, presentation and controller.
3. What is dependency injection? Supply dependencies instead of constructing them internally.
4. Monolith vs modular monolith? A modular monolith stays one deployment but has clear internal boundaries.
5. Why separate app and server? Testing and composition without automatically binding a port.
6. When is a repository layer useful? When persistence complexity or dependency substitution warrants it.

## Practice

- Refactor your task API into app, routes, controllers, services and models.
- Remove req/res usage from services.
- Move hard-coded settings into validated config.
- Design PR Mentor's auth, GitHub and review modules and write their interfaces.
