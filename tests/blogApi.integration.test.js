import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {
  BlogApiError,
  createBlog,
  deleteBlog,
  fetchBlogById,
  fetchBlogs,
  resetApiBaseUrl,
  setApiBaseUrl,
  updateBlog,
} from '../src/services/blogApi.js';

const require = createRequire(import.meta.url);
const jsonServer = require('json-server');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, '..', 'db.json');

function startTestJsonServer() {
  const seedData = JSON.parse(readFileSync(dbPath, 'utf8'));
  const app = jsonServer.create();
  const router = jsonServer.router(seedData);
  const middlewares = jsonServer.defaults({ logger: false });

  app.use(middlewares);
  app.use(router);

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
      });
    });
  });
}

test('JSON Server CRUD, search, 1000-word limit, and error handling integration', async (t) => {
  const { server, baseUrl } = await startTestJsonServer();
  setApiBaseUrl(baseUrl);

  t.after(async () => {
    resetApiBaseUrl();
    await new Promise((resolve) => server.close(resolve));
  });

  // 1. Read all seeded blogs
  const initialBlogs = await fetchBlogs();
  assert.equal(initialBlogs.length, 4);
  assert.equal(initialBlogs[0].title, 'Why Concise Essays Outlast Endless Threads');

  // 2. Search by keyword across title/author/content
  const byTitle = await fetchBlogs({ query: 'Railways' });
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].title, 'Sunset Railways Along the Western Coast');

  const byAuthor = await fetchBlogs({ query: 'Elena' });
  assert.equal(byAuthor.length, 1);
  assert.equal(byAuthor[0].author, 'Elena Rostova');

  const noMatches = await fetchBlogs({ query: 'zzzznonexistentkeyword' });
  assert.equal(noMatches.length, 0);

  // 3. Create blog with text, images, and videos
  const created = await createBlog({
    title: 'Integration Created Blog',
    author: 'Test Runner',
    category: 'Engineering',
    content: 'First paragraph.\n\nSecond paragraph testing images and videos.',
    images: [{ url: '/media/studio-desk.svg', caption: 'Studio desk' }],
    videos: [{ url: 'https://youtu.be/M7lc1UVf-VE', caption: 'Demo video' }],
  });
  assert.ok(created.id !== undefined && created.id !== null);
  assert.equal(created.title, 'Integration Created Blog');
  assert.equal(created.images.length, 1);
  assert.equal(created.videos.length, 1);

  // 4. Read single blog by ID
  const fetched = await fetchBlogById(created.id);
  assert.equal(fetched.title, 'Integration Created Blog');

  // 5. Update blog via PUT and verify ID & createdAt preservation
  const updated = await updateBlog(created.id, {
    title: 'Integration Updated Blog',
    author: 'Test Runner',
    category: 'Design',
    content: 'Updated concise blog content.',
    images: [{ url: '/media/calm-architecture.svg', caption: 'Updated cover' }],
    videos: [],
    createdAt: created.createdAt,
  });
  assert.equal(updated.id, created.id);
  assert.equal(updated.title, 'Integration Updated Blog');
  assert.equal(updated.category, 'Design');
  assert.equal(updated.createdAt, created.createdAt);

  // 6. Reject >1000 words before sending to JSON Server
  const tooManyWords = Array.from({ length: 1001 }, (_, i) => `w${i}`).join(' ');
  await assert.rejects(
    () =>
      createBlog({
        title: 'Over Limit Blog',
        author: 'Test Runner',
        category: 'General',
        content: tooManyWords,
      }),
    (err) => err instanceof BlogApiError && /1000-word limit/i.test(err.message)
  );

  // 7. Delete blog and confirm 404 afterward
  await deleteBlog(created.id);
  await assert.rejects(
    () => fetchBlogById(created.id),
    (err) => err instanceof BlogApiError && err.status === 404
  );

  // 8. Verify network error message when API server is unreachable
  setApiBaseUrl('http://127.0.0.1:1');
  await assert.rejects(
    () => fetchBlogs(),
    (err) => err instanceof BlogApiError && err.isNetworkError === true
  );
});
