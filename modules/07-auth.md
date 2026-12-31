# 07 — Authentication & Authorization

Authentication asks who the caller is. Authorization asks what the authenticated caller may do. Authentication is not enough: every protected resource must also enforce object-level access.

## Register and login

1. Validate and normalize email and password.
2. Hash passwords using an appropriate password KDF (e.g. Argon2id or bcrypt).
3. Store email and resulting password hash, never plaintext.
4. At login, fetch the required hash and compare using the library.
5. Create an authenticated session or issue a short-lived signed access token.
6. Validate authorization on each protected request.

bcrypt includes a salt in the stored hash. Its work factor trades CPU cost for guessing resistance; benchmark it for your system, apply request limits, and respect bcrypt's input byte limit. Hashing is one-way; encryption is reversible with a key. Never store passwords using a fast plain SHA hash.

```js
import bcrypt from 'bcryptjs';

const password = 'example-not-a-real-password';
const passwordHash = await bcrypt.hash(password, 12);
const matches = await bcrypt.compare(password, passwordHash);
console.log(matches);
```

## JWT

A typical signed JWT has header.payload.signature, encoded using base64url. It is not encrypted by default; don't insert confidential data. Verification must check signature, allowed algorithm, expiry, issuer and audience.

```js
import jwt from 'jsonwebtoken';

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error('JWT_SECRET required'); // use a strong random secret
const config = { issuer: 'task-api', audience: 'task-client' };

export function issueAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id) },
    secret,
    { ...config, algorithm: 'HS256', expiresIn: '15m' }
  );
}

export function requireAuth(req, res, next) {
  const header = req.get('Authorization') ?? '';
  const match = header.match(/^Bearer (\S+)$/i);
  if (!match) return res.status(401).json({ error: 'Authentication required' });
  try {
    const claims = jwt.verify(match[1], secret, {
      ...config, algorithms: ['HS256']
    });
    if (typeof claims === 'string' || typeof claims.sub !== 'string') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.userId = claims.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
```

Do not use jwt.decode as authentication; it does not verify the signature.

## Protected routes and authorization

```js
router.get('/:id', requireAuth, async (req, res) => {
  const task = await Task.findOne({
    _id: req.params.id,
    owner: req.userId
  });
  if (!task) return res.status(404).json({ error: 'Task not found' });
  res.json(task);
});
```

Validate ID format before querying. The owner filter prevents insecure direct object references (IDOR). RBAC checks roles like user/admin; object-level authorization additionally checks the requested resource. Read roles from trusted server records or carefully managed verified claims; never let callers self-assign roles.

## Sessions vs tokens

| Server-side session | Signed access JWT |
|---|---|
| Browser stores opaque session ID | Client presents signed token |
| Server stores session state | Server verifies signature and claims |
| Easy immediate revocation | Revocation requires strategy or short expiry |
| Shared store needed for scale | Verification can be distributed |

Cookie is a transport/storage mechanism; it can carry a session ID or JWT. Use HttpOnly, Secure in HTTPS production and an appropriate SameSite setting. Cookies are automatically attached to matching requests; protect cookie-authenticated writes against CSRF. LocalStorage is readable by scripts, so XSS can steal tokens. HttpOnly helps protect token confidentiality against script access but cannot stop all XSS-driven actions.

```js
res.cookie('session', opaqueSessionId, {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  maxAge: 15 * 60 * 1000
});
```

Rotate session identifiers after login. Logout destroys a server-side session; deleting an access JWT in the client does not invalidate copies. Refresh tokens should be protected, rotated and revocable. Use a maintained auth library when possible.

## OAuth 2.0 and OpenID Connect

OAuth 2.0 delegates access to protected resources; OpenID Connect builds authentication on OAuth. An authorization-code flow sends the user to the identity provider, returns a code, exchanges it at the backend, and verifies the result. Use state against request forgery, PKCE against code interception, strict redirect URI matching and least privilege scopes; use nonce for appropriate OpenID Connect flows.

For PR Mentor, request the minimum GitHub API access required and keep provider tokens on the server. Prefer narrowly scoped installations/tokens rather than unnecessary broad repository privileges.

## Interview recall

1. Authentication vs authorization? Identity vs permissions.
2. Why bcrypt, not encryption? Password verification doesn't require recovering the original.
3. Is JWT secret data? Signed payload is readable; signature protects integrity.
4. Access token vs refresh token? Short-lived API credential vs protected credential used to renew access.
5. Cookies vs sessions? Browser-held value vs server-side authentication state.
6. How prevent one user reading another's tasks? Scope database reads/writes by authenticated identity and verify permissions.
7. OAuth vs JWT? OAuth is an authorization framework; JWT is a token representation.

## Practice

- Implement register, login and /me; return no password hash.
- Use generic login failure messages; add rate limits.
- Verify expired/altered tokens fail.
- Test that two users cannot read, update or delete each other's tasks.
- Draw the PR Mentor sign-in and GitHub permission flow.
