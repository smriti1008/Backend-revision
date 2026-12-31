# 10 — Advanced APIs

## Pagination, searching, filtering and sorting

Offset pagination is simple: skip (page - 1) * limit, then take limit. Large offsets can be costly and changing data can shift page contents. Cursor pagination uses a stable ordered key, suited for frequent list reads.

```js
app.get('/api/tasks', requireAuth, async (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);
  if (!Number.isInteger(page) || page < 1 || page > 1000 ||
      !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ error: 'Invalid pagination' });
  }
  const filter = { owner: req.userId };
  const status = req.query.status;
  if (status !== undefined) {
    if (!['todo', 'doing', 'done'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    filter.status = status;
  }
  const [items, total] = await Promise.all([
    Task.find(filter).sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit).limit(limit).lean(),
    Task.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
});
```

A count can change between reads or become expensive. For cursor pagination, sort by (createdAt, _id) descending and filter for records older than the last returned pair; request limit + 1 to determine hasMore. Validate or sign opaque cursor values to enforce their expected format and scope. Allowlist sort keys. Use indexed full-text/search functionality for text queries instead of unbounded user-supplied regular expressions.

## File uploads

Multipart/form-data carries files and text fields. Use a maintained parser such as Multer with limits, a single known field and an explicit storage policy. Check size and actual file type (not just the client filename or declared MIME). Generate storage keys, avoid path traversal, scan as appropriate and set safe download headers. Store large files in object storage rather than database documents when practical. Use signed URLs for controlled direct uploads/downloads.

## External APIs

```js
const response = await fetch(
  'https://api.github.com/repos/octocat/Hello-World/pulls',
  {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN
    },
    signal: AbortSignal.timeout(10_000)
  }
);
if (!response.ok) throw new Error('GitHub API failed: ' + response.status);
const pulls = await response.json();
```

Use environment-supplied authorized tokens. Validate user-provided owner/repo identifiers, not arbitrary URLs. Handle 401, 403, 404, 429 and 5xx differently; retry only transient failures when safe. Respect rate-limit headers and Retry-After, use exponential backoff plus jitter, and cap attempts. Never retry non-idempotent actions blindly. Limit response size, timeout and concurrency. Cache results with appropriately scoped keys.

For PR Mentor: retrieve PR metadata and changed files via GitHub API, bound diff sizes, send permitted data for analysis, validate structured model output and store reviews. Handle deleted/binary/too-large files explicitly.

## Response design

Consistency example:

```json
{
  "items": [],
  "pagination": { "page": 1, "limit": 20, "total": 0 }
}
```

A long-running task can return 202 Accepted with job ID and status endpoint. A client can poll using backoff or subscribe to updates.

## Interview recall

1. Offset vs cursor pagination? Numerical offset vs stable continuation key.
2. Why bound page size? Resource predictability and abuse resistance.
3. Why include a timeout? External service calls may otherwise tie up resources indefinitely.
4. What is exponential backoff? Increasing waits between retries, often randomized.
5. Multipart vs JSON? Multipart accommodates file bytes and mixed fields.
6. 201 vs 202? Created now vs accepted for later processing.

## Practice

- Implement pagination, status filter and allowlisted sorting.
- Add search for task titles using an appropriate search strategy.
- Build an endpoint returning metadata for a specified public GitHub PR using known host and validated identifiers.
- Simulate an external timeout and rate limit.
- Design an upload endpoint with safe filenames and type/size limits.
