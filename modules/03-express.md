# 03 — Express.js

Express.js is a **web framework built on top of Node.js**. It makes it easier to create HTTP servers, define routes, process requests, write middleware and send responses.

Node.js supplies the underlying HTTP functionality. Express adds a convenient API and a request-processing pipeline, so we do not have to manually check every HTTP method and URL. Each snippet illustrates a concept; sections 1, 5 (create and mount a router), and 7 present runnable setups. When experimenting, add snippets to a fresh Express app rather than registering all examples together.

| Node.js HTTP module | Express.js |
|---|---|
| `http.createServer()` | `express()` creates an application |
| Manually check method and URL | `app.get()`, `app.post()`, etc. |
| Manually parse JSON request bodies | `express.json()` |
| Set headers and serialize JSON manually | `res.status().json()` |
| `server.listen()` | `app.listen()` starts an HTTP server |

## 1. Set up your first Express server

```bash
mkdir express-revision
cd express-revision
npm init -y
npm pkg set type=module
npm install express@5
```

- `npm init -y` creates package.json.
- `npm pkg set type=module` enables ES module syntax in .js files.
- `npm install express@5` installs Express 5. Express is not a built-in Node module.

Create **server.js**:

```js
import express from 'express';

const app = express();

app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(3000, () => {
  console.log('Server running');
});
```

### Line-by-line explanation

| Code | What happens? |
|---|---|
| `import express from 'express'` | Imports the Express package using ESM syntax. |
| `const app = express()` | Calls the Express factory function and creates an application instance. The app stores configurations, middleware and routes. |
| `app.use(express.json({ limit: '100kb' }))` | Registers a built-in middleware that parses incoming JSON bodies and limits their size to 100 KB. It is registered before the routes so their handlers can use req.body. |
| `app.get('/health', ...)` | Registers a handler for GET requests to /health. This line defines the route; it does not execute its callback immediately. |
| `(req, res) => { ... }` | Callback executed when a matching HTTP request reaches this route. req represents the incoming request; res represents the outgoing response. |
| `res.json({ ok: true })` | Serializes the object to JSON, sets the content type, sends the response and ends it. Status defaults to 200 if not set otherwise. |
| `app.listen(3000, callback)` | Creates an HTTP server using the app and starts listening on port 3000. The callback runs when the server begins listening successfully. |

Run the server:

```bash
node server.js
```

In another terminal, or in Postman, send:

```bash
curl -i http://localhost:3000/health
```

Expected response: **200 OK**, with the JSON body:

```json
{ "ok": true }
```

A /health endpoint provides a basic indication that the server is responding; this particular example does not check database connectivity.

> Tip: A GET request made from your browser address bar is enough to test this route. Test POST, PATCH and DELETE requests using Postman or curl.

## 2. Routing in Express

A **route** is a combination of an HTTP method, a path and one or more handler functions.

Syntax:

```js
app.METHOD(PATH, HANDLER);
```

METHOD is replaced by get, post, put, patch or delete. A handler is the function that processes a matched request.

```js
app.get('/books', (req, res) => {
  res.json({ message: 'Get all books' });
});

app.post('/books', (req, res) => {
  res.json({ message: 'POST book route matched' });
});
```

Both routes have the same path, but they match different HTTP methods. GET is generally used to read resources; POST commonly creates resources or performs actions. Express does not create database records automatically: you write that logic inside the handler or call a service. The POST snippet is a routing demonstration, not a real creation endpoint.

| Method | Express syntax | Typical purpose |
|---|---|---|
| GET | `app.get('/books', handler)` | Read books |
| POST | `app.post('/books', handler)` | Create a book |
| PUT | `app.put('/books/:id', handler)` | Replace a resource |
| PATCH | `app.patch('/books/:id', handler)` | Partially update a resource |
| DELETE | `app.delete('/books/:id', handler)` | Delete a resource |

Express checks registered middleware and routes in order. It compares the incoming method and path against matching routes. If a handler finishes the response, the request stops progressing normally.

## 3. Request and response objects

### Request object — req

The req object contains the client's input and information about the request. Express extends Node's incoming request object with convenient properties.

| Property | Example | Value |
|---|---|---|
| `req.method` | GET /books | GET |
| `req.params.id` | /books/42 with route /books/:id | "42" |
| `req.query.category` | /books?category=fiction | "fiction" |
| `req.body` | JSON POST body | Parsed JS object |
| `req.get('Authorization')` | Authorization header | Header value or undefined |
| `req.path` | /books?category=fiction | /books |
| `req.originalUrl` | /api/books/42?details=true | Original URL, including mount prefix and query |

**Route parameters** identify a resource or another variable part of a route:

```js
app.get('/books/:id', (req, res) => {
  const id = req.params.id;
  res.json({ bookId: id });
});
```

Request: GET /books/42

Response: `{ "bookId": "42" }`

The colon in :id tells Express to capture that segment of the URL. Route parameters normally arrive as strings; validate or convert them as required.

**Query parameters** are optional values appended to the URL after ?:

```js
app.get('/books', (req, res) => {
  const category = req.query.category;
  const search = req.query.search;
  res.json({ category, search });
});
```

Request: GET /books?category=fiction&search=adventure

Response: `{ "category": "fiction", "search": "adventure" }`

These handlers simply echo inputs for demonstration; real routes would fetch or filter records. Validate query values; clients can supply unexpected shapes or repeated parameters.

**Request body** contains data submitted by a client (for example, when registering or creating a book).

```js
app.use(express.json());

app.post('/books', (req, res) => {
  const { title, price } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim() ||
      typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: 'Valid title and price required' });
  }
  res.status(200).json({ title: title.trim(), price });
});
```

Request: POST /books with header Content-Type: application/json and body:

```json
{ "title": "My Book", "price": 499 }
```

Here express.json parses the JSON into a JS value before the handler reads it. The handler checks the types and returns validated values. In a real creation route, save the book to the database and respond with 201 Created. JSON parsing is not the same as validation.

Read route parameters with req.params, query parameters with req.query, and submitted body data with req.body. Treat all client input as untrusted.

### Response object — res

The res object helps you construct and send an HTTP response.

| Method | Purpose |
|---|---|
| `res.status(201)` | Sets the status code; does not finish the response by itself |
| `res.json({ ... })` | Sends a JSON response |
| `res.send('Hello')` | Sends a response body such as text or HTML |
| `res.sendStatus(404)` | Sets and sends a status response |
| `res.sendStatus(204)` | Sends a status with no body |
| `res.set('X-Example', 'value')` | Sets a response header |
| `res.redirect('/login')` | Redirects the client, normally with a 302 status |
| `res.end()` | Ends the response |

```js
function sendBook(book, res) {
  if (!book) {
    return res.status(404).json({ error: 'Book not found' });
  }

  res.status(200).json(book);
}
```

Here book is assumed to have been obtained from a database or service and passed into the response helper. return exits the current function after returning the error response, preventing the second response from being sent.

## 4. Middleware — what it is and why we use it

**Middleware is a function that executes as part of the request-response pipeline**, usually before the final route handler. It has access to the request, response and next function. Middleware can be reused across multiple endpoints.

```js
function middleware(req, res, next) {
  // Read or modify req/res.
  next();
}
```

What can middleware do?

- Log incoming requests or measure their duration.
- Parse incoming JSON, form or cookie data.
- Authenticate users before protected routes.
- Validate requests before business logic executes.
- Add context such as a user ID or request ID to req.
- Return an early response if a request is invalid or unauthorized.
- Forward errors to a central error-handling function.

### The next() function

`next()` passes control to the next matching middleware or route handler. It is provided by Express, not by Node's native HTTP request object.

A typical middleware must either:

1. Call next() to continue.
2. Send a response to end the request.
3. Call next(err) to pass an error to error-handling middleware.

Calling neither next() nor a response method leaves the request pending. Calling next() after already sending the final response can cause errors such as "Cannot set headers after they are sent".

```mermaid
flowchart TD
  R[Incoming request] --> M[Logging middleware]
  M -->|next| P[JSON parser]
  P -->|next| A[Validation or auth middleware]
  A -->|Valid: next| H[Route handler]
  A -->|Invalid: respond| E[400 or 401]
  H --> S[200 or 201 response]
  P -->|Error| X[Error middleware]
  H -->|Error| X
```

### Example 1: Understand middleware order

```js
app.use((req, res, next) => {
  console.log('Middleware 1');
  next();
});

app.use((req, res, next) => {
  console.log('Middleware 2');
  next();
});

app.get('/health', (req, res) => {
  console.log('Route handler');
  res.json({ ok: true });
});
```

After sending GET /health, the console prints:

```text
Middleware 1
Middleware 2
Route handler
```

Why? The two functions were registered before the route. Each calls next() so Express continues to the next function. The handler sends the final JSON response.

If Middleware 1 does not call next() or respond, Middleware 2 and the route handler are not reached. If you register a middleware after a route that ends the response, it will not run for that request.

### Example 2: Custom logging middleware

```js
function logger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    console.log(
      req.method,
      req.originalUrl,
      res.statusCode,
      Date.now() - start + 'ms'
    );
  });

  next();
}

app.use(logger);
```

Line-by-line:

- `function logger(req, res, next)`: reusable middleware function.
- `const start = Date.now()`: records when this middleware begins.
- `res.on('finish', callback)`: registers an event listener executed after the response has been handed to the underlying system for transmission.
- `console.log(...)`: logs method, URL, status and elapsed time, e.g. GET /health 200 3ms.
- `next()`: lets the request proceed immediately.
- `app.use(logger)`: registers logger for matching requests regardless of HTTP method.

Notice that the finish listener logs the actual response status later, while next() allows the remaining request processing to happen now. Avoid logging sensitive URLs, request bodies, passwords or authorization headers in production.

### Example 3: Early response from middleware

```js
function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    return res.status(415).json({
      error: 'Content-Type must be application/json'
    });
  }

  next();
}

app.post('/books', requireJson, (req, res) => {
  res.json({ received: req.body });
});
```

requireJson runs only for this POST route. If the wrong content type is submitted, it sends a 415 response and exits. Otherwise next() invokes the final handler. Register express.json() above this route to parse JSON. Content-type checks are not a substitute for validating the parsed body.

### Types of Express middleware

| Type | How it is registered | Example |
|---|---|---|
| Application-level | `app.use(logger)` | Logging for all requests |
| Path-specific application-level | `app.use('/api', logger)` | Logging for the /api path prefix |
| Router-level | `router.use(logger)` | Logging for one group of routes |
| Route-specific | `app.post('/books', validate, handler)` | Validate only this route |
| Built-in | `app.use(express.json())` | Parse JSON |
| Third-party | `app.use(cors(...))` | Browser CORS configuration |
| Error-handling | `app.use((err, req, res, next) => ...)` | Format errors |

### Built-in middleware in detail

```js
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/static', express.static('public'));
```

- **express.json()** parses appropriately typed JSON request bodies. The limit bounds accepted body size. Malformed JSON and oversized bodies can produce parser errors.
- **express.urlencoded()** parses URL-encoded form submissions (such as an HTML form). extended: true allows parsing nested values; validate the final data.
- **express.static()** serves files from a directory. For example, public/logo.png becomes accessible at /static/logo.png in this configuration. Only place intentionally public files inside that directory.

Each of these function calls creates a middleware function. In contrast, app.use(logger) passes an existing middleware function directly.

### Third-party middleware

These packages must be installed separately before importing and configuring them.

```bash
npm install cors cookie-parser helmet
```

```js
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

app.use(helmet());
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(cookieParser());
```

- Helmet adds useful HTTP security headers.
- CORS configures which browser origins may access cross-origin responses; it is not authorization.
- cookie-parser parses the Cookie header into req.cookies. It does not authenticate users merely by parsing their cookies.

See [Module 9](09-security.md) for security considerations.

### app.use() vs app.get()

| app.use() | app.get() |
|---|---|
| Registers middleware or mounts a router | Registers a GET route |
| Usually handles all methods on a matching path prefix | Matches GET for the specified route path |
| Frequently calls next() | Frequently sends the final response |
| Path is optional; default is / | Route path is specified |

## 5. Express Router — organizing routes

A **router is a modular, mountable collection of routes and middleware**. Express provides express.Router(), often called a mini Express application. A router is not a standalone HTTP server: it handles the requests delegated to it when mounted on an app (or another router).

Why do we use it? Imagine BookMart has 20 user routes, 15 book routes and 10 order routes. Putting all of them in server.js makes the code hard to maintain. Instead:

```text
server.js
routes/
  books.routes.js
  users.routes.js
  orders.routes.js
```

Each file owns one group of related endpoints. This simplifies organization, testing and reuse. It also lets us apply middleware to only one route group.

### Example: create and mount a router

**routes/tasks.js**

```js
import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json([]);
});

router.get('/:id', (req, res) => {
  res.json({ id: req.params.id });
});

export default router;
```

Line-by-line:

1. `import { Router } from 'express'`: imports the Router factory.
2. `const router = Router()`: creates a router instance that can register routes and middleware.
3. `router.get('/', handler)`: registers a GET route relative to where the router is mounted.
4. `router.get('/:id', handler)`: captures a task identifier from the remaining path.
5. `export default router`: exports this instance so the server can import and mount it.

**server.js**

```js
import express from 'express';
import taskRouter from './routes/tasks.js';

const app = express();

app.use(express.json());
app.use('/api/tasks', taskRouter);

app.listen(3000, () => console.log('Server running'));
```

The key line is `app.use('/api/tasks', taskRouter)`. It **mounts the router** under the /api/tasks path prefix: requests matching that prefix enter the router, which matches its own relative path.

| Mount prefix | Router path | Full endpoint |
|---|---|---|
| /api/tasks | / | GET /api/tasks |
| /api/tasks | /:id | GET /api/tasks/42 |

When the client calls GET /api/tasks/42:

```mermaid
flowchart LR
  A[GET /api/tasks/42] --> B[Express application]
  B --> C["Mount: /api/tasks"]
  C --> D["Router matches /:id"]
  D --> E["req.params.id = 42"]
  E --> F[JSON response]
```

Output: `{ "id": "42" }`

Don't repeat the mount prefix inside a router: if the router is mounted on /api/tasks, writing router.get('/api/tasks', ...) would register /api/tasks/api/tasks.

### Router-level and route-specific middleware

```js
router.use((req, res, next) => {
  console.log('Task router:', req.path);
  next();
});

function validateId(req, res, next) {
  if (!/^\d+$/.test(req.params.id)) {
    return res.status(400).json({ error: 'ID must be numeric' });
  }
  next();
}

router.get('/stats', (req, res) => {
  res.json({ total: 0 });
});

router.get('/:id', validateId, (req, res) => {
  res.json({ id: req.params.id });
});
```

The router-level middleware applies to requests that enter this router. validateId runs only for the /:id route. The numeric ID check is a teaching example; real MongoDB ObjectIds need different validation.

Register the literal /stats path before /:id so /stats is not captured and processed as an ID. Middleware and route registration order matters.

### Route vs router vs controller

| Concept | Responsibility |
|---|---|
| Route | Maps HTTP method + path to one or more functions |
| Router | Groups related routes and middleware; mounted at a path prefix |
| Middleware | Reusable request-processing step |
| Controller | Contains endpoint-specific orchestration and sends a response |
| Service | Implements business logic; can be used outside HTTP handlers |

A controller is a design convention, not a special Express object. You can define a handler in a separate controller file and import it into the router.

## 6. Error handling and 404 middleware

At the end of the normal routes, register a fallback for unmatched requests and centralized error-handling middleware.

```js
// After all routes.
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Body too large' });
  }

  console.error(err.name);
  res.status(500).json({ error: 'Internal server error' });
});
```

Why these lines?

- The regular 404 handler runs when no earlier route or middleware has sent a response. A missing route is not automatically a thrown error.
- Error middleware has **four arguments** (err, req, res, next), distinguishing it from normal middleware.
- `res.headersSent` checks whether the response has already begun; delegate to Express rather than trying to send another response.
- Parser errors receive helpful 400 or 413 status codes.
- Unexpected errors get a generic 500 message. Avoid sending internal stack traces or secrets to the client.

### Forward errors using next(err)

```js
app.get('/example', (req, res, next) => {
  try {
    throw new Error('Something failed');
  } catch (err) {
    next(err);
  }
});
```

The explicit next(err) skips ordinary middleware and forwards the error to a matching error handler. This example intentionally throws to demonstrate the error path.

Express 5 also automatically forwards rejected promises from returned async route handlers:

```js
app.get('/example-async', async (req, res) => {
  throw new Error('Async failure');
});
```

In Express 4, rejected async handlers require explicit forwarding via try/catch with next(err) or a wrapper. Detached background tasks still require their own error handling, even in Express 5.

See [Module 8](08-errors-validation.md) for custom error classes and schema validation.

## 7. Put it all together — mini Task API

Build this small, complete in-memory example. It uses the same Express 5 setup from section 1. The purpose is to understand middleware and router flow without a database.

```text
express-revision/
  server.js
  middleware/
    logger.js
  routes/
    tasks.js
```

**middleware/logger.js**

```js
export function logger(req, res, next) {
  console.log(req.method, req.originalUrl);
  next();
}
```

**routes/tasks.js**

```js
import { Router } from 'express';
import { randomUUID } from 'node:crypto';

const router = Router();
const tasks = [];

function validateTask(req, res, next) {
  const title = req.body?.title;

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Title is required' });
  }

  req.validatedTitle = title.trim();
  next();
}

router.get('/', (req, res) => {
  res.json(tasks);
});

router.get('/:id', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);

  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json(task);
});

router.post('/', validateTask, (req, res) => {
  const task = {
    id: randomUUID(),
    title: req.validatedTitle,
    status: 'todo'
  };

  tasks.push(task);
  res.status(201).json(task);
});

export default router;
```

**server.js**

```js
import express from 'express';
import { logger } from './middleware/logger.js';
import taskRouter from './routes/tasks.js';

const app = express();

app.use(logger);
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/tasks', taskRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON' });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Body too large' });
  }

  console.error(err.name);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(3000, () => console.log('Server running'));
```

### Trace a POST request, step by step

Send a request from Postman or curl:

```bash
curl -i -X POST http://localhost:3000/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Revise Express"}'
```

1. Express receives POST /api/tasks.
2. logger prints the method and URL, then calls next().
3. express.json() parses the incoming JSON body into req.body.
4. app.use('/api/tasks', taskRouter) forwards the request to the tasks router.
5. router.post('/', validateTask, handler) matches the relative path and HTTP method.
6. validateTask reads req.body.title, rejects blank or invalid titles, or stores the trimmed value in req.validatedTitle.
7. next() passes control to the route handler.
8. The handler creates a task with randomUUID(), pushes it to the array, sets 201 and returns the JSON response.

Example 201 response (the generated ID will differ):

```json
{
  "id": "8c73dd5b-7e03-498d-b4d8-afcc8e9d4d55",
  "title": "Revise Express",
  "status": "todo"
}
```

Other requests to test:

| Request | Expected |
|---|---|
| GET /health | 200 with ok: true |
| GET /api/tasks | 200 with tasks array |
| GET /api/tasks/{returned-id} | 200 with a task |
| POST /api/tasks with title missing | 400 from validateTask |
| GET /api/tasks/nonexistent | 404 Task not found |
| GET /unknown | 404 Route not found |
| POST /api/tasks with malformed JSON and appropriate content type | 400 from error middleware |

This project has no authentication or persistent database. Tasks are lost when the server restarts. It is for local practice, not production deployment. Continue with [Module 4 — REST APIs](04-rest-apis.md) and the [practice project](../practice/README.md) to add update/delete, pagination, persistence and authorization.

## 8. Common mistakes

| Mistake | What to do instead |
|---|---|
| req.body is undefined | Register express.json() before routes, and send the correct Content-Type |
| Request keeps loading forever | Call next() or return a response from every applicable middleware path |
| Cannot set headers after they are sent | Avoid sending twice; use return for early responses |
| Route returns 404 unexpectedly | Check method, mount prefix, relative route path and registration order |
| /stats matches /:id | Register literal paths before overlapping parameter routes |
| Router does not respond | Export the router and mount it on app.use() |
| Error handler is never reached | Register it after routes and use the four-argument signature |
| API accepts invalid input | Validate body, parameters and query separately; parsing alone is not validation |

## 9. Interview recall

1. **What is Express.js?** A Node.js web framework providing routing, middleware and convenient HTTP request-response APIs.
2. **How is Express different from Node.js?** Node is a JavaScript runtime with native HTTP facilities; Express is a framework that simplifies server-side HTTP work.
3. **What is middleware?** A function that participates in processing a request, with access to req, res and next; it can modify, continue, terminate or forward an error.
4. **What happens if we forget next()?** Unless the middleware sends a response or forwards an error another way, the request remains pending.
5. **What does express.json() do?** Parses matching JSON request bodies and populates req.body; it does not validate business rules.
6. **Why use app.use()?** To register middleware or mount a router on a matching path prefix, independent of HTTP method.
7. **What is express.Router()?** A mountable collection of related routes and middleware.
8. **app.use vs app.get?** app.use registers middleware or routers on prefixes; app.get registers GET route handlers.
9. **What is the difference between req.params, req.query and req.body?** Path variables, URL query values and parsed request payload, respectively.
10. **How do you protect routes?** Register an authentication/authorization middleware before the protected handler, verify credentials and enforce access to the requested resource.
11. **What is error middleware?** A four-parameter function (err, req, res, next) used to handle forwarded errors centrally.
12. **Why register middleware before routes?** Express evaluates applicable middleware and routes in their registration order.
13. **What is the difference between a 404 fallback and an error handler?** A fallback handles unmatched routes; an error handler handles propagated errors.
14. **Middleware vs controller?** Middleware handles reusable pipeline concerns; a controller implements endpoint-specific orchestration.
15. **Can a router have its own middleware?** Yes, using router.use() or route-specific handlers.

## 10. Practice

- Create a basic health API and explain every line without looking at the notes.
- Create GET /api/users/:id, GET /api/users?role=admin and POST /api/users.
- Write logging middleware that records the method, URL, response status and elapsed time.
- Create a products router and mount it under /api/products.
- Add a route-specific validator to POST /api/products.
- Add a /stats route and a /:id route; explain why their order matters.
- Test invalid JSON, unknown routes and deliberately thrown errors using Postman.
- Refactor the mini Task API to keep route handlers in a controller file.
- Extend the API with PATCH and DELETE routes, then connect a MongoDB database.

## Further reading

- [Express routing guide](https://expressjs.com/en/guide/routing.html)
- [Express middleware guide](https://expressjs.com/en/guide/using-middleware.html)
- [Express error handling guide](https://expressjs.com/en/guide/error-handling.html)
