require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Snippet = require('../src/models/Snippet');
const Note = require('../src/models/Note');
const APIReference = require('../src/models/APIReference');
const Collection = require('../src/models/Collection');
const Activity = require('../src/models/Activity');

const runIntegration = Boolean(process.env.MONGODB_URI);

test(
  'Full MERN backend integration: Auth, CRUD, Collections, Dashboard, Search, Ownership',
  { skip: !runIntegration },
  async () => {
    await connectDB(process.env.MONGODB_URI);
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));

    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api`;
    const suffix = Date.now();
    const email1 = `dev1_${suffix}@example.com`;
    const email2 = `dev2_${suffix}@example.com`;

    const request = async (path, options = {}, token = null) => {
      const res = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const body = await res.json();
      return { status: res.status, body };
    };

    try {
      // 1. Register user 1 & user 2
      const reg1 = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: 'Dev One', email: email1, password: 'Password123!' }),
      });
      assert.equal(reg1.status, 201);
      assert.ok(reg1.body.token);
      assert.equal(reg1.body.user.password, undefined);
      const token1 = reg1.body.token;

      const reg2 = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: 'Dev Two', email: email2, password: 'Password123!' }),
      });
      assert.equal(reg2.status, 201);
      const token2 = reg2.body.token;

      // 2. Login & Profile update
      const login1 = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email1, password: 'Password123!' }),
      });
      assert.equal(login1.status, 200);
      assert.ok(login1.body.token);

      const profileRes = await request(
        '/auth/profile',
        {
          method: 'PUT',
          body: JSON.stringify({ name: 'Dev One Updated', preferences: { theme: 'midnight' } }),
        },
        token1
      );
      assert.equal(profileRes.status, 200);
      assert.equal(profileRes.body.user.name, 'Dev One Updated');
      assert.equal(profileRes.body.user.preferences.theme, 'midnight');

      // 3. Snippet CRUD
      const snipCreate = await request(
        '/snippets',
        {
          method: 'POST',
          body: JSON.stringify({
            title: 'Debounce Hook',
            description: 'Custom React debounce hook',
            language: 'typescript',
            code: 'export const useDebounce = (v) => v;',
            tags: ['react', 'hooks'],
            category: 'React',
          }),
        },
        token1
      );
      assert.equal(snipCreate.status, 201);
      const snippetId = snipCreate.body.snippet._id;

      // Ownership isolation check (user 2 cannot access user 1's snippet)
      const forbiddenGet = await request(`/snippets/${snippetId}`, {}, token2);
      assert.equal(forbiddenGet.status, 404);

      const snipUpdate = await request(
        `/snippets/${snippetId}`,
        {
          method: 'PUT',
          body: JSON.stringify({ title: 'Debounce Hook v2' }),
        },
        token1
      );
      assert.equal(snipUpdate.status, 200);
      assert.equal(snipUpdate.body.snippet.title, 'Debounce Hook v2');

      // 4. Note CRUD
      const noteCreate = await request(
        '/notes',
        {
          method: 'POST',
          body: JSON.stringify({
            title: 'JWT Architecture Notes',
            content: '# JWT\n- Use short expiry\n- Store securely',
            category: 'Security',
            tags: ['jwt', 'auth'],
          }),
        },
        token1
      );
      assert.equal(noteCreate.status, 201);
      const noteId = noteCreate.body.note._id;

      // 5. API Reference CRUD
      const apiCreate = await request(
        '/apis',
        {
          method: 'POST',
          body: JSON.stringify({
            name: 'GitHub User API',
            description: 'Fetch authenticated user profile',
            baseUrl: 'https://api.github.com',
            endpoint: '/user',
            method: 'GET',
            authType: 'Bearer Token',
            headers: [{ key: 'Accept', value: 'application/vnd.github+json' }],
            exampleRequest: 'curl -H "Authorization: Bearer TOKEN" https://api.github.com/user',
            exampleResponse: '{"login": "octocat"}',
            tags: ['github', 'rest'],
          }),
        },
        token1
      );
      assert.equal(apiCreate.status, 201);
      const apiId = apiCreate.body.api._id;

      // 6. Collection CRUD + Add/Remove resources
      const colCreate = await request(
        '/collections',
        {
          method: 'POST',
          body: JSON.stringify({
            name: 'Frontend Starter Kit',
            description: 'Essential hooks and APIs',
            color: '#3b82f6',
          }),
        },
        token1
      );
      assert.equal(colCreate.status, 201);
      const colId = colCreate.body.collection._id;

      const addSnip = await request(
        `/collections/${colId}/resources`,
        {
          method: 'POST',
          body: JSON.stringify({ resourceType: 'snippet', resourceId: snippetId }),
        },
        token1
      );
      assert.equal(addSnip.status, 200);
      assert.equal(addSnip.body.collection.counts.snippets, 1);

      const addNote = await request(
        `/collections/${colId}/resources`,
        {
          method: 'POST',
          body: JSON.stringify({ resourceType: 'note', resourceId: noteId }),
        },
        token1
      );
      assert.equal(addNote.status, 200);
      assert.equal(addNote.body.collection.counts.total, 2);

      // 7. Global Search
      const searchRes = await request('/search?q=Debounce', {}, token1);
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.body.results.snippets.length, 1);

      // 8. Dashboard
      const dashRes = await request('/dashboard', {}, token1);
      assert.equal(dashRes.status, 200);
      assert.equal(dashRes.body.counts.snippets, 1);
      assert.equal(dashRes.body.counts.notes, 1);
      assert.equal(dashRes.body.counts.apis, 1);
      assert.equal(dashRes.body.counts.collections, 1);
      assert.ok(dashRes.body.recentActivity.length >= 4);

      // 9. Delete resources & verify cascade pull from collection
      const delSnip = await request(`/snippets/${snippetId}`, { method: 'DELETE' }, token1);
      assert.equal(delSnip.status, 200);

      const colAfterDel = await request(`/collections/${colId}`, {}, token1);
      assert.equal(colAfterDel.body.collection.counts.snippets, 0);

      await request(`/notes/${noteId}`, { method: 'DELETE' }, token1);
      await request(`/apis/${apiId}`, { method: 'DELETE' }, token1);
      await request(`/collections/${colId}`, { method: 'DELETE' }, token1);
    } finally {
      const testUsers = await User.find({ email: { $in: [email1, email2] } }).select('_id');
      const userIds = testUsers.map((u) => u._id);
      if (userIds.length) {
        await Promise.all([
          Snippet.deleteMany({ user: { $in: userIds } }),
          Note.deleteMany({ user: { $in: userIds } }),
          APIReference.deleteMany({ user: { $in: userIds } }),
          Collection.deleteMany({ user: { $in: userIds } }),
          Activity.deleteMany({ user: { $in: userIds } }),
          User.deleteMany({ _id: { $in: userIds } }),
        ]);
      }
      await new Promise((resolve) => server.close(resolve));
      await mongoose.disconnect();
    }
  }
);
