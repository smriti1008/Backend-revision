# 14 — System Design Fundamentals

System design means choosing components and their interactions to meet functional and non-functional requirements. Explain your tradeoffs; do not add complexity simply because a technology is popular.

## Start with requirements

- Functional: what must the system do?
- Non-functional: latency, throughput, reliability, durability, security, cost.
- Constraints: team size, budget, expected traffic, data volume, provider limits.

Estimate before designing. Example: 10,000 reviews/day is about 0.116 reviews/second on average, but peaks, review duration and external model limits matter. If jobs take 30 seconds and arrival rate peaks at 2 jobs/second, a stable system needs roughly 60 concurrent in-flight jobs on average at that peak, before accounting for overhead or variability. These numbers are illustrative, not real product forecasts.

## Scaling

Vertical scaling increases one machine's resources. Horizontal scaling adds instances. A load balancer distributes traffic, performs health checks and routes around unhealthy instances. Stateless API compute can scale independently if shared state lives in external services.

```mermaid
flowchart TD
  U[Clients] --> LB[Load balancer]
  LB --> A[API replica 1]
  LB --> B[API replica 2]
  A --> DB[(Database)]
  B --> DB
  A --> C[(Shared cache)]
  B --> C
  A --> Q[(Queue)]
  B --> Q
  Q --> W[Workers]
  W --> DB
```

Scaling API replicas does not fix slow DB queries. Measure bottlenecks first; use suitable indexes, bounded queries, connection pooling and caching. Scale workers according to queue lag, external quotas and job durations.

## Database and distributed-system tradeoffs

- Replication: maintain data copies to improve availability, sometimes read scaling; replication lag can cause stale reads.
- Sharding: distribute data across partitions, increasing complexity around routing and queries.
- Consistency: define how soon reads must reflect writes and how conflicts are handled.
- Availability: continue serving acceptable responses despite some failures.
- CAP: under a network partition, a distributed system must trade between strong consistency (in the CAP sense) and availability. It is not simply "choose any two all the time".
- ACID: atomicity, consistency, isolation, durability describe transaction properties.
- Idempotency: repeated operations must not multiply intended effects.
- Rate limiting: protect bounded capacity; consider token bucket, fixed/sliding windows and quota scoping.

## Monolith vs microservices

| Modular monolith | Microservices |
|---|---|
| One deployment, clear modules | Independent service deployments |
| Simple local calls and transactions | Network calls and distributed failure |
| Good first choice for a small team | Useful for distinct scaling/ownership needs |
| Shared release cadence | More CI, monitoring and operational work |

Start with a modular monolith if the product is small. Add workers for long jobs without immediately splitting every module into services.

## Case study: PR Mentor

**Requirements:** User signs in, submits GitHub PR reference, reviews permitted changed files, sees AI-suggested bugs, security risks and improvements, and can revisit review history.

**Scope and safeguards:** Only authorized repo content; no automatic code changes; validate outputs, bound data size, external spend and latency; provide progress and cancellation when possible.

```mermaid
flowchart TD
  UI[React frontend] --> API[Node + Express API]
  API --> AUTH[GitHub OAuth / App]
  API --> DB[(MongoDB reviews)]
  API -->|enqueue| Q[(Job queue)]
  Q --> W[Review worker]
  W --> GH[GitHub API]
  W --> LLM[LLM provider]
  W --> DB
  UI -->|poll status| API
```

Suggested endpoints:

| Method | Path | Purpose |
|---|---|---|
| GET | /api/auth/me | Authenticated identity |
| POST | /api/reviews | Validate request and enqueue |
| GET | /api/reviews/:id | Review status/result |
| GET | /api/reviews | Paginated owned review history |
| POST | /api/reviews/:id/cancel | Request cancellation if supported |

A review can store owner, repo owner/name, PR number, commit SHA, status, model/config version, structured findings and timestamps. Index owner + createdAt; deduplicate jobs by owner/PR/SHA/config as appropriate. A finding can contain file path, relevant line reference, severity, explanation and suggested fix. Verify line references against fetched diff rather than trusting model claims.

### Failure handling

- Private/deleted PR or missing authorization: report clear non-sensitive errors.
- Provider rate limit: delay jobs within quota.
- Very large diff: skip/truncate only with explicit disclosure or split bounded chunks.
- LLM output invalid: validate against schema, retry in a bounded manner, mark failed/partial.
- Worker crash: recover pending work; no duplicate final output.
- Credential revoked: recheck authorization as needed; don't retain unused secrets.
- Repository text may contain hostile instructions: treat it as data; do not execute it.

## Interview recall

1. Horizontal vs vertical scaling? More machines vs stronger machine.
2. Why load balance? Share traffic and route around unhealthy instances.
3. What is a bottleneck? The limiting resource or component.
4. Replication vs sharding? Copies of data vs partitions of data.
5. What is eventual consistency? Replicas converge over time, permitting temporary divergence.
6. When use a queue? When asynchronous and retriable work should not hold HTTP requests open.
7. Why start with a modular monolith? Lower operational cost while retaining code boundaries.
8. What happens when an external service is unavailable? Apply timeouts, bounded retries, queue/backpressure, clear status and fallback where appropriate.

## Practice

- Estimate throughput and storage for 5,000 tasks and 10,000 reviews/day.
- Draw high-level designs for BookMart and PR Mentor.
- Identify likely bottlenecks, failure modes and security boundaries for each.
- Explain which features you would build in the MVP vs after observing scale.
- Mock interview: design a GitHub PR review service in 30 minutes; state requirements first, then APIs, data, architecture, failures and tradeoffs.
