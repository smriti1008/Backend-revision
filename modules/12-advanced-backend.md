# 12 — Advanced Backend

## Caching and Redis

A cache keeps frequently accessed results close to the application to reduce repeated work. Redis is an in-memory data store commonly used for caching, shared sessions, rate limiting and queue infrastructure.

Cache-aside pattern:

1. Read cache using a deterministic key.
2. On a miss, fetch from the source of truth.
3. Store result with a TTL.
4. Invalidate or update affected entries after writes.

```js
const key = 'task:' + userId + ':' + taskId;
const cached = await redis.get(key);
if (cached !== null) return JSON.parse(cached);

const task = await Task.findOne({ _id: taskId, owner: userId }).lean();
if (task) await redis.set(key, JSON.stringify(task), { EX: 60 });
return task;
```

This illustrates node-redis style options after initialization. Include tenant/user scope in private-cache keys. Check current authorization before serving cached private data. Invalidate on relevant changes; TTL limits staleness but does not guarantee consistency. Protect against cache stampedes using request coalescing/locks or staggered expiry. Do not cache secrets or unbounded results.

## Background jobs and queues

Use a queue for long-running or retriable work such as emails, reports or AI reviews. The API creates a job and quickly returns 202; a worker consumes it, records status and handles failures.

```mermaid
flowchart LR
  A[POST /reviews] --> B[API creates pending review]
  B --> Q[(Job queue)]
  B --> C[202 and review ID]
  Q --> W[Worker]
  W --> G[GitHub + LLM APIs]
  W --> D[(Save status and result)]
  C --> P[GET /reviews/:id]
  P --> D
```

BullMQ is one Node queue library backed by Redis. Illustrative code (separate API and worker processes):

```js
import { Queue, Worker } from 'bullmq';

const connection = { host: '127.0.0.1', port: 6379 };
const queue = new Queue('reviews', { connection });

await queue.add('analyze', { reviewId }, {
  jobId: reviewId,
  attempts: 3,
  backoff: { type: 'exponential', delay: 1000 }
});

const worker = new Worker('reviews', async job => {
  await analyzeAndPersist(job.data.reviewId);
}, { connection, concurrency: 2 });
```

Both reviewId and analyzeAndPersist are app-defined. Delivery is generally at least once under failure; design idempotent handlers. Record pending/running/completed/failed states and progress. Bound retries/dead-letter or failed-job handling and concurrent external requests. If database write and queue publication must be reliable together, consider the transactional outbox pattern rather than assuming they are atomic.

## WebSockets vs SSE vs polling

| Technique | Direction | Best for |
|---|---|---|
| Polling | Client repeats requests | Simplicity, low-frequency updates |
| Server-Sent Events | Server → client | Streaming progress |
| WebSocket | Bidirectional | Chat, games, collaboration |

Socket.IO offers event-based communication on top of its transport protocol. It is not wire-compatible with raw WebSocket clients.

```js
import http from 'node:http';
import { Server } from 'socket.io';
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'https://app.example.com' }
});

io.use(async (socket, next) => {
  try {
    socket.data.userId = await verifySocketCredential(socket.handshake.auth.token);
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});
io.on('connection', socket => {
  socket.join('user:' + socket.data.userId);
});
// after verifying the result belongs to the user:
io.to('user:' + ownerId).emit('review:updated', { reviewId, status });
server.listen(3000);
```

verifySocketCredential and ownerId are application-defined. Authenticate handshakes; authorize each room/resource and event. Check browser Origin as appropriate. Across replicas, use a compatible shared adapter; consider sticky sessions if long-polling is enabled. CORS alone is not WebSocket authentication.

## Webhooks

A webhook is an HTTP callback sent by a provider when an event occurs. Unlike polling, the provider initiates a request. When integrating GitHub, use the configured webhook secret and verify its signature over the exact raw body before JSON parsing.

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

app.post('/webhooks/github', express.raw({ type: 'application/json', limit: '1mb' }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body)) return res.sendStatus(400);
    const secret = process.env.GITHUB_WEBHOOK_SECRET;
    if (!secret) return res.sendStatus(503);
    const sig = req.get('X-Hub-Signature-256') ?? '';
    const expected = 'sha256=' + createHmac('sha256', secret)
      .update(req.body).digest('hex');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return res.sendStatus(401);
    const payload = JSON.parse(req.body.toString('utf8'));
    const delivery = req.get('X-GitHub-Delivery');
    await persistAndEnqueueOnce(delivery, payload);
    res.sendStatus(202);
  }
);
```

Mount this route before global JSON parsing, validate expected event types and schemas, and deduplicate delivery IDs using durable storage. persistAndEnqueueOnce is an application service and must be idempotent. Acknowledge only after durable acceptance. Don't log private payloads or secrets.

## Transactions and concurrency

Transactions group changes to maintain invariants. Atomic conditional writes avoid read-then-write races on stock or balances. Optimistic locking checks a version in update predicates; pessimistic locking serializes access in databases that support it. Never assume a Node single thread prevents races across await points, DB clients or processes.

## Interview recall

1. Why use cache-aside? Reduce repeated reads while keeping the database as source of truth.
2. What is TTL? A time-to-live before expiration.
3. Why use queues? Decouple work from request latency and permit controlled retries.
4. Why idempotent jobs? A retry or duplicate delivery may run a job again.
5. WebSocket vs HTTP? Persistent bidirectional connection vs request-response interactions.
6. What are webhooks? Provider-initiated callbacks.
7. How prevent race conditions? Atomic operations, transactions, lock/version checks and idempotent designs.

## Practice

- Draw a cache invalidation plan for the tasks list.
- Add a review job with pending/running/completed/failed states.
- Send progress to a connected client via SSE or Socket.IO.
- Sign a test webhook with a local dummy secret and verify it; reject altered bodies.
- Simulate duplicate job delivery and demonstrate that results are not duplicated.
