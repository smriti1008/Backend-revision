# 01 — Backend Fundamentals

## Client-server architecture

The client (a browser, mobile app or other service) sends a request. The server authenticates the caller, runs business logic and may read/write persistent storage before returning a response.

```mermaid
flowchart LR
  A[React client] -->|HTTP request| B[Express server]
  B -->|Query| C[(Database)]
  C -->|Result| B
  B -->|HTTP response| A
```

A server is a process listening for requests; the host is the machine or environment where it runs. A port distinguishes services on one host. An API is a contract for communicating with software, not necessarily an HTTP endpoint.

## HTTP request-response cycle

1. The browser parses the URL and resolves the domain using DNS.
2. It establishes a connection; HTTPS negotiates TLS to encrypt traffic.
3. It sends an HTTP request (method, target, headers, optional body).
4. The backend processes it: routing, middleware, business logic, database.
5. It responds with a status code, headers and optional body.
6. The client handles the result.

HTTP is stateless: independent requests do not automatically remember a previous interaction. Applications use cookies, sessions or tokens to associate requests with identities.

### Example

```http
POST /api/tasks HTTP/1.1
Host: example.test
Content-Type: application/json
Authorization: Bearer <token>

{"title":"Revise Node.js"}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{"id":"123","title":"Revise Node.js","completed":false}
```

| Method | Meaning | Properties |
|---|---|---|
| GET | Retrieve resource | Safe, idempotent |
| POST | Create or perform action | Usually not idempotent |
| PUT | Replace resource at known URI | Idempotent |
| PATCH | Partial update | Not inherently idempotent |
| DELETE | Remove resource | Idempotent intended effect |

Idempotent does not mean identical response; it means repeating a request has the same intended effect on state.

| Code | Use |
|---|---|
| 200 | Successful operation |
| 201 | Created |
| 204 | Success with no body |
| 400 | Bad request |
| 401 | Missing or invalid authentication |
| 403 | Access refused |
| 404 | Resource not found |
| 409 | Conflict |
| 422 | Content semantically invalid |
| 429 | Rate limit exceeded |
| 500 | Unexpected server failure |
| 503 | Temporarily unavailable |

## URL parts, headers and body

Given `https://example.test/api/tasks/123?include=owner`, the scheme is https, host is example.test, path is /api/tasks/123, and query contains include=owner. A route parameter is an application-defined variable in a path. A fragment (#section) is generally not sent to the server.

- Headers: metadata, authorization, cookies, content type, cache directives.
- Body: data being submitted or returned.
- JSON: a text data format; JavaScript object literals are not automatically JSON.

HTTP vs HTTPS: HTTPS uses TLS, protecting confidentiality and integrity in transit. It does not fix insecure business logic or guarantee that a site is honest.

## Runnable example

Save as server.mjs and run `node server.mjs`.

Code stepvise explanation: 1. Import the HTTP module - http is a built-in Node.js module, provides functionality for creating HTTP servers.
                           2. Create an HTTP server - http.createServer() creates an HTTP server. It accepts a callback function that executes                                whenever the server receives an HTTP request.
                           3. Check the requested route - This condition checks two things:
                                                        - Is the HTTP method GET?
                                                        - Is the requested path /health?
                                                          Both conditions must be true.
                           4. Set the response status and headers 
                           5. Send the response - There are three things happening here:
                                                - JSON.stringify() converts a JavaScript object into a JSON string.
                                                - res.end() sends the response body and finishes the response.
                                                - return exits the callback function, preventing the remaining code from executing.
                           6. Handle invalid routes - If the previous condition is false, the server returns a 404 Not Found response.
                           7. Start the server
                           
```js
import http from 'node:http';

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok' }));
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(3000, () => console.log('Listening on 3000'));
```

Try `curl -i http://localhost:3000/health` and `curl -i http://localhost:3000/missing`. Inspect status, headers and body separately.

## Interview recall

1. What is the difference between DNS and HTTP? DNS resolves names; HTTP defines how clients and servers exchange messages.
2. Why do we need a database? Durable structured storage, query capabilities and consistency across server restarts.
3. What is the difference between 401 and 403? 401 indicates invalid/missing credentials, while 403 indicates refused access.
4. What does stateless HTTP mean? Requests are independent at the protocol level; application state must be conveyed or stored separately.
5. GET vs POST? GET retrieves without intending to change server state; POST submits data or invokes an operation.

## Practice

- Draw the chain for logging into BookMart: browser → server → database → response.
- Explain what happens if DNS fails versus if the API returns 500.
- Add a /time route returning the current ISO timestamp.
- Use browser DevTools Network to identify method, status, headers and response for one of your own applications.
