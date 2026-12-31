# 02 — Node.js

## Architecture

Node.js is a JavaScript runtime, not a language or a framework. V8 executes JavaScript. Node's native bindings expose APIs like filesystem and networking.
Libuv is an open-source, cross-platform C library that provides Node.js with an event loop, asynchronous I/O and a thread pool.

```js
import fs from 'node:fs';
console.log("Start");
fs.readFile("data.txt", "utf8", (err, data) => {
    console.log(data);
});
console.log("End");
```
In above code:
How libuv works internally
1. V8 executes console.log("Start").
2. Node.js encounters the asynchronous fs.readFile() operation.
3. libuv delegates filesystem work to its thread pool.
4. The main JavaScript thread continues executing and prints End.
5. The filesystem operation finishes.
6. The event loop facilitates execution of the callback on the main JavaScript thread.
7. The file contents are printed.

Instead of waiting for the file to be read, Node.js continues executing other code. This is called non-blocking I/O.

What is the libuv thread pool?
libuv maintains a thread pool that has 4 worker threads by default.

It handles operations such as:
- Asynchronous filesystem operations
- Certain DNS operations, such as dns.lookup()
- Cryptographic operations
- Compression operations
Not every asynchronous operation uses the thread pool. Network I/O generally uses the operating system's asynchronous I/O mechanisms.

It allows Node.js to handle multiple operations concurrently without blocking the main JavaScript thread.

Is Node.js single-threaded or multithreaded?
This is a very common interview question.

Node.js executes JavaScript on a single main thread by default. However, internally, it can use multiple threads through libuv and other runtime components.
Therefore, single-threaded JavaScript execution does not mean single-threaded Node.js architecture.

JavaScript on a typical Node process executes on one main thread. That does not mean every underlying operation is single-threaded. I/O can be handled by OS facilities, and tasks such as some filesystem and crypto operations use a worker pool.

The event loop coordinates phases (timers, pending callbacks, poll, check, close callbacks, among others). Promise callbacks use the microtask queue. Node also has a nextTick queue; it is processed before returning to regular event-loop work, though exact ordering can depend on the execution context (including ESM vs CommonJS). Avoid memorizing a universal setTimeout/setImmediate ordering.

```js
console.log('A');
setTimeout(() => console.log('timer'), 0);
Promise.resolve().then(() => console.log('promise'));
console.log('B');
// A, B, promise, timer
```

A synchronous operation blocks the main JS thread. Asynchronous I/O lets the thread process other callbacks while waiting. CPU-heavy work still blocks even if it appears inside an async function. Use worker threads or separate processes for expensive computation.

## CommonJS vs ESM

```js
// math.cjs
module.exports = { add: (a, b) => a + b };
// main.cjs
const { add } = require('./math.cjs');
console.log(add(2, 3));
```

```js
// math.mjs
export const add = (a, b) => a + b;
// main.mjs
import { add } from './math.mjs';
console.log(add(2, 3));
```

Use .mjs or package.json's type=module for ESM. Use .cjs for explicit CommonJS. Relative ESM imports normally need extensions. Named exports differ from default exports. Keep one convention across your project.

## npm and configuration

```bash
npm init -y
npm install express
npm install --save-dev nodemon
npm run dev
```

package.json describes package metadata, scripts and dependency ranges. package-lock.json pins a resolved dependency tree; commit it. npm ci installs based on the lockfile for reproducible CI. Dependencies run in production; devDependencies support development/build/test.

```json
{
  "type": "module",
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js"
  }
}
```

Use process.env for configuration. On compatible Node versions, `node --env-file=.env src/server.js` loads a local environment file; use one configuration strategy consistently. Validate required settings at startup; never log tokens/passwords.

## Promises and async/await

```js
import { readFile } from 'node:fs/promises';

async function printConfig() {
  try {
    const raw = await readFile('./config.json', 'utf8');
    console.log(JSON.parse(raw));
  } catch (err) {
    console.error('Could not load config:', err.message);
  }
}
await printConfig();
```

await suspends the current async function, not the entire Node process. A rejected promise becomes a thrown error at await. Promise.all runs independent pending operations concurrently and rejects as soon as any rejects; it does not cancel the rest. Promise.allSettled returns every outcome.

```js
const [user, orders] = await Promise.all([
  findUser(userId),
  findOrders(userId)
]);
```

Here findUser/findOrders are application functions. Do not use Promise.all for dependent operations or unlimited batches.

## Buffers, streams and events

A Buffer holds bytes. Streams process data incrementally, avoiding loading an entire large file into memory. Readable produces chunks; writable consumes; duplex does both; transform modifies data.

```js
import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

await pipeline(
  createReadStream('input.txt'),
  createWriteStream('copy.txt')
);
```

pipeline handles backpressure and propagates errors. EventEmitter emits named events to registered listeners; its ordinary listeners run synchronously when emitted.

## Interview recall

1. Why is Node useful for I/O-heavy APIs? It handles many concurrent waiting operations without blocking on each one.
2. Can a CPU-bound loop block Node? Yes. Workers or processes isolate CPU-heavy work.
3. Promise.all vs Promise.allSettled? Fail fast vs collect all outcomes.
4. What are streams? Incremental data processing with backpressure.
5. What is middleware compared to Node? Middleware belongs to frameworks or application composition; Node is the runtime.
6. Why commit package-lock.json? Reproducibility of dependency resolution.

## Practice

- Predict output of the event-loop snippet, then run it.
- Create a JSON file, load it with readFile and handle invalid JSON.
- Compare copying a large file with readFile/writeFile and pipeline.
- Build a function fetching two independent endpoints concurrently, using dummy local endpoints.
