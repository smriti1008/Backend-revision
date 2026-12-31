# Complete Backend Revision — Node.js & Express

A revision-first guide for developers who have already built MERN applications. Go from HTTP fundamentals to production-minded API design using JavaScript (ES modules), Node.js, Express and MongoDB.

## Curriculum

| Module | Reading | Practice |
|---|---|---|
| 01 | [Backend fundamentals](modules/01-backend-fundamentals.md) | Trace HTTP requests |
| 02 | [Node.js](modules/02-nodejs.md) | Event loop and file I/O |
| 03 | [Express.js](modules/03-express.md) | Middleware and routes |
| 04 | [REST APIs](modules/04-rest-apis.md) | Task CRUD |
| 05 | [MongoDB](modules/05-mongodb.md) | Queries and aggregation |
| 06 | [Mongoose](modules/06-mongoose.md) | Models and references |
| 07 | [Authentication & authorization](modules/07-auth.md) | Login and protected routes |
| 08 | [Error handling & validation](modules/08-errors-validation.md) | Validation and error middleware |
| 09 | [Backend security](modules/09-security.md) | Harden an API |
| 10 | [Advanced APIs](modules/10-advanced-apis.md) | Pagination and external APIs |
| 11 | [Backend architecture](modules/11-architecture.md) | Refactor to MVC |
| 12 | [Advanced backend](modules/12-advanced-backend.md) | Cache, queues, sockets and webhooks |
| 13 | [Testing & deployment](modules/13-testing-deployment.md) | Test and deploy |
| 14 | [System design fundamentals](modules/14-system-design.md) | Design a PR review platform |

## How to revise

1. Read the concepts and predict the output of each example before looking at the explanation.
2. Type out the code rather than copying it blindly.
3. Answer the interview questions without notes; compare with the answers.
4. Complete the exercise. Revisit concepts you could not explain.
5. Build the [Task API practice project](practice/README.md), then extend it using the modules.

## 7-day plan (about 4–5 hours each day)

| Day | Modules | Deliverable |
|---|---|---|
| 1 | 1–3 | Basic server with middleware |
| 2 | 4–6 | Persistent CRUD API |
| 3 | 7–8 | Protected routes and structured errors |
| 4 | 9–10 | Security checklist and pagination |
| 5 | 11 | Routes/controllers/services refactor |
| 6 | 12 | Design asynchronous reviews and live updates |
| 7 | 13–14 | Tests, deployment and mock interview |

## Setup

Use a maintained Node.js LTS release (Node 22 or later is suitable for these examples). Most chapters use ES modules; add `"type": "module"` in package.json or use .mjs files. Install only the dependencies a chapter requires. Code blocks are instructional snippets unless explicitly presented as a complete runnable file; data models, imports and environment setup are sometimes assumed.

Keep all secrets outside Git. Use `.env.example` for placeholder names rather than committing `.env` files.

## Reference documentation

- [Node.js](https://nodejs.org/docs/latest/api/)
- [Express](https://expressjs.com/)
- [MongoDB](https://www.mongodb.com/docs/)
- [Mongoose](https://mongoosejs.com/docs/)
- [MDN HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)

The chapters are original learning notes, not copies of the official documentation. Follow upstream documentation when choosing dependency versions or deployment configuration.
