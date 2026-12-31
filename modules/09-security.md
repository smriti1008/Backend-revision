# 09 — Backend Security

Security is a set of defenses, not one package. Build on least privilege, deny by default, secure defaults, trusted dependencies and explicit validation.

## CORS

Cross-origin resource sharing is a browser-enforced mechanism for controlling whether JavaScript from one origin may read responses from another. Origin includes scheme, host and port. Preflight OPTIONS checks some cross-origin requests.

```js
import cors from 'cors';
app.use(cors({
  origin: 'https://app.example.com',
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE']
}));
```

Do not use wildcard origin with credentialed browser requests. CORS is not authentication and does not prevent server-to-server calls. It also does not by itself prevent CSRF.

## Common risks and defenses

| Risk | Meaning | Defense |
|---|---|---|
| Broken access control | Caller accesses unauthorized resources | Check identity, role and ownership on server |
| Injection | Untrusted input changes query/command meaning | Parameterization; allowlist; typed schema |
| XSS | Untrusted script executes in user's browser | Contextual output encoding, no unsafe HTML, CSP |
| CSRF | Browser sends authenticated unwanted action | CSRF token, origin checks, appropriate cookies; no state changes via GET |
| SSRF | Server contacts unwanted destination | Permit known hosts/schemes; block private networks; constrain redirects and DNS resolution |
| Credential theft | Password/token exposure | TLS, hashing, short token lifetime, secure cookies, secret rotation |
| Resource exhaustion | Abusive or expensive requests | Rate/size/time limits, bounded queues and concurrency |

Use parameterized SQL queries instead of string concatenation. With MongoDB, validate scalar fields and build query objects yourself; do not pass arbitrary req.body into find or update operations. Do not pass user input into shell commands.

## Basic middleware setup

```js
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: 'https://app.example.com' }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', rateLimit({
  windowMs: 60_000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false
}));
```

Use tighter limits and appropriate per-account protections on auth routes, with monitoring and abuse handling. Configure trusted proxy settings only for the actual deployment topology; spoofed forwarding headers can otherwise undermine IP limits. Use shared rate-limit state across replicas. Rate limits shown are examples, not universal safe settings.

## Secrets and data

- Keep credentials in environment/secret management; never commit them.
- Use least privilege DB accounts and provider scopes.
- Avoid logging auth headers, passwords, tokens or sensitive bodies.
- Use HTTPS and set secure cookies.
- Rotate compromised credentials; deleting them from the latest commit is not sufficient.
- Avoid including security-sensitive values in URLs or error messages.
- Update dependencies and review relevant advisories; a clean audit is not proof of security.

## GitHub/LLM application considerations

PR Mentor processes untrusted repository content. A PR may contain code that tries to instruct the model. Treat diffs and comments as data, not authority. Do not allow arbitrary model-generated shell commands or automatic destructive repository writes. Validate repository URLs, set quotas/timeouts, limit file sizes and scopes, and require human review before posting suggestions. Avoid sending private code to an external model unless authorized.

## Interview recall

1. Is CORS server authorization? No; it governs browser cross-origin response access.
2. XSS vs CSRF? Script execution vs forged authenticated action.
3. Why HttpOnly? Inhibits scripts from reading that cookie.
4. Why Helmet? Adds useful response security headers; does not fix business logic.
5. How prevent NoSQL injection? Validate scalar data and allowlist query operations.
6. What is least privilege? Give only the access necessary for the task.
7. Why not rely on frontend checks? Attackers can bypass the frontend and call APIs directly.

## Practice

- Review your own Task or BookMart API against the table.
- Try invalid object-valued query parameters and confirm they are rejected in your local server.
- Verify authorization with two separate test accounts.
- Ensure .env is ignored and responses/logs contain no tokens or password hashes.
- Design safe restrictions for fetching user-provided PR URLs.
