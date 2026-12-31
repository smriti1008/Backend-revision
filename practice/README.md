# Practice — Task API

This runnable learning project is a small in-memory API using **Node.js + Express 5**. It includes CRUD, validation, filtering, pagination, centralized errors and HTTP integration tests. The later milestones ask you to extend it with MongoDB, authentication and production features. This intentionally does not simulate a production-ready multi-user service.

## Run

From this folder, with a maintained Node.js LTS version:

```bash
npm install
npm start
```

Open http://localhost:3000/health. Run tests using `npm test`.

## Endpoints

| Method | Path | Body |
|---|---|---|
| GET | /health | — |
| GET | /api/tasks?status=todo&page=1&limit=10 | — |
| POST | /api/tasks | {"title":"Study"} |
| GET | /api/tasks/:id | — |
| PATCH | /api/tasks/:id | {"status":"done"} |
| DELETE | /api/tasks/:id | — |

Status values: todo, doing, done. Titles must be 1–150 characters after trimming.

```bash
curl -i -X POST localhost:3000/api/tasks \
  -H 'Content-Type: application/json' -d '{"title":"Revise Express"}'
curl -i localhost:3000/api/tasks
```

## Revision milestones

- [ ] Replace the in-memory Map with a Task model and MongoDB connection.
- [ ] Model User with unique email, hash passwords, add register/login and /me.
- [ ] Protect every task endpoint and scope CRUD by owner. Test two users.
- [ ] Move routes/controllers/services/models into separate modules.
- [ ] Add request validation, safe logging, CORS, security headers and rate limits.
- [ ] Add cursor pagination, search and indexed queries.
- [ ] Create a Redis-backed cache and invalidate after writes.
- [ ] Add queue-backed export/review jobs and progress updates.
- [ ] Add integration tests with isolated database and mocked external API.
- [ ] Commit the generated package-lock.json, configure CI and deploy securely.

The chapters contain implementation examples and discussion for each milestone.
