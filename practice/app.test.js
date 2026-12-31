import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from './app.js';

test('Task API: health, validation, CRUD, filtering and 404', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) =>
    server.close(err => err ? reject(err) : resolve())));
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = (path, method = 'GET', body) => fetch(base + path, {
    method,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  });

  let res = await request('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });

  res = await request('/api/tasks', 'POST', { title: '  ' });
  assert.equal(res.status, 400);

  res = await request('/api/tasks', 'POST', { title: 'Study backend' });
  assert.equal(res.status, 201);
  const task = await res.json();
  assert.equal(task.status, 'todo');
  assert.equal(res.headers.get('location'), '/api/tasks/' + task.id);

  res = await request('/api/tasks/' + task.id);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).title, 'Study backend');

  res = await request('/api/tasks/' + task.id, 'PATCH', { status: 'done' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'done');

  res = await request('/api/tasks?status=todo');
  assert.equal((await res.json()).items.length, 0);
  res = await request('/api/tasks?status=done&page=1&limit=1');
  assert.equal((await res.json()).items[0].id, task.id);
  assert.equal((await request('/api/tasks?limit=999')).status, 400);

  res = await request('/api/tasks/' + task.id, 'DELETE');
  assert.equal(res.status, 204);
  assert.equal(await res.text(), '');
  assert.equal((await request('/api/tasks/' + task.id)).status, 404);

  res = await fetch(base + '/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'INVALID_JSON');
});
