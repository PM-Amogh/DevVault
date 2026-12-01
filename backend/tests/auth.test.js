const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const User = require('../src/models/User');

const startTestServer = async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  return server;
};

test('GET /api/auth/me without token returns 401', async () => {
  const server = await startTestServer();
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
    const body = await res.json();

    assert.equal(res.status, 401);
    assert.equal(body.success, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/auth/register validates input fields', async () => {
  const server = await startTestServer();
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', password: '123' }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
    assert.ok(Array.isArray(body.errors) && body.errors.length >= 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/auth/login validates input fields', async () => {
  const server = await startTestServer();
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bad', password: '' }),
    });
    const body = await res.json();

    assert.equal(res.status, 400);
    assert.equal(body.success, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('User model toJSON never exposes password', () => {
  const user = new User({
    name: 'Test Dev',
    email: 'dev@example.com',
    password: 'hashedpassword123',
  });
  const json = user.toJSON();

  assert.equal(json.password, undefined);
  assert.equal(json.email, 'dev@example.com');
  assert.equal(json.name, 'Test Dev');
});
