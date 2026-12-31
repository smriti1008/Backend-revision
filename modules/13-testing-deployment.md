# 13 — Testing & Deployment

## Testing strategy

- Unit: isolated function/service, using fake dependencies.
- Integration: API routing, middleware, database boundaries.
- End-to-end: realistic flow through deployed or test components.
- Contract: verify agreed request/response schemas.
- Load: measure latency, throughput, error rates under representative workloads.

Test successes and failures. For an authenticated task API, cover malformed input, no/expired credentials, ownership boundaries, duplicate inserts, database failure and concurrent writes.

## Unit test with built-in Node test runner

```js
// price.js
export function total(items) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

// price.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { total } from './price.js';

test('calculates cart total', () => {
  assert.equal(total([{ price: 499, quantity: 2 }]), 998);
});
test('empty cart is zero', () => {
  assert.equal(total([]), 0);
});
```

Run node --test. Prefer integer minor currency units for money rather than floating-point amount calculations.

## Integration test with Supertest

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('health endpoint returns 200', async () => {
  const app = createApp();
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});
```

Use dedicated isolated test data, reset state between tests and never run destructive tests against production. Mock external services explicitly and add controlled integration tests for genuine provider behavior.

## Logging and observability

- Logs: structured events with timestamp, severity, request ID and safe metadata.
- Metrics: requests per second, error rate, p50/p95/p99 latency, resource utilization; queue depth and job lag.
- Traces: link spans across HTTP, database and worker calls.

Redact secrets and sensitive data. Distinguish expected client errors (4xx) from infrastructure/programming failures (5xx). Add health and readiness endpoints; readiness should reflect essential dependencies. Set alerts based on service goals, not solely CPU.

## Deployment checklist

1. Define build/start commands, runtime and environment settings.
2. Provision database and necessary network access with least-privilege credentials.
3. Run tests and dependency/security checks in CI.
4. Deploy to a managed platform or VM/container; use HTTPS.
5. Connect health checks, logs, metrics and alerts.
6. Use graceful shutdown, rollback plan, backups, restore tests and compatible migrations.
7. Verify actual endpoint behavior and authorization in the target environment.

Persistent WebSocket connections and long-running workers need a hosting environment that supports them; short-lived serverless request functions may not fit. Use platform documentation to evaluate constraints.

## Docker

A container bundles application dependencies and runtime. Images are immutable build artifacts; containers are running instances. Volumes provide persistence independent of container lifecycle.

Illustrative Dockerfile (requires package-lock.json and a start script):

```dockerfile
FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --chown=node:node . .
USER node
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
```

Use a .dockerignore excluding node_modules, .env, .git and test artifacts. Keep secrets outside image layers, choose a supported patched base image and pin versions/digests as appropriate. Deploy database separately with proper persistence.

## CI/CD

Continuous integration runs automated checks on each change. Continuous delivery keeps deployable builds ready; continuous deployment automatically releases passing changes.

Example GitHub Actions workflow (requires a committed lockfile):

```yaml
name: Backend checks
on:
  push:
  pull_request:
jobs:
  test:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
```

For production pipelines, review action versions, pin trusted revisions and scope credentials. Separate deployment permissions from test jobs; untrusted PR code must not receive production secrets.

## Interview recall

1. Unit vs integration tests? Isolated behavior vs interactions between components.
2. Why test 401/403? Verify the security boundary, not just the happy path.
3. Image vs container? Build template vs running instance.
4. Why npm ci? Reproducible install from lockfile.
5. What is graceful shutdown? Stop accepting new work, finish/limit ongoing work, close resources.
6. What are p95 latency and error rate? 95th-percentile latency and proportion of failed requests.

## Practice

- Test health, create, read, edit, delete, 400 and 404 using the practice project.
- Add two-account authorization tests to your persistent implementation.
- Set up CI running npm ci and npm test.
- Write a deployment runbook: settings, database, health, logs, rollback.
