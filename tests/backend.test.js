import test from 'node:test';
import assert from 'node:assert/strict';
import { startBackend } from '../backend/index.js';
import { readConfig } from '../backend/config.js';

const env = { BOT_TOKEN: '123456:test_token', WEBHOOK_SECRET: 'independent_test_secret', MINI_APP_URL: 'https://app.example', WEBHOOK_URL: 'https://backend.example', PORT: '3000' };
async function boot(t, overrides = {}, register = async () => true, handle = async () => {}) {
  const registrations = [], updates = [], logs = [];
  const runtime = await startBackend({
    env: { ...env, ...overrides }, host: '127.0.0.1', listenPort: 0, log: message => logs.push(message),
    botFactory: async () => ({ telegram: { setWebhook: async (...args) => { registrations.push(args); return register(...args); } }, handleUpdate: async update => { updates.push(update); return handle(update); } }),
  });
  t.after(() => runtime.close());
  const base = `http://127.0.0.1:${runtime.server.address().port}`;
  const post = (secret, body = '{"update_id":1}', contentType = 'application/json') => fetch(`${base}/bot/webhook`, { method: 'POST', headers: { ...(secret === undefined ? {} : { 'x-telegram-bot-api-secret-token': secret }), 'content-type': contentType }, body });
  return { runtime, base, post, registrations, updates, logs };
}

test('empty webhook URL listens without a registration or a ready claim', async t => {
  const app = await boot(t, { WEBHOOK_URL: '' });
  assert.equal(await app.runtime.registration, 'listening_unconfigured');
  assert.equal(app.registrations.length, 0);
  assert.equal((await fetch(`${app.base}/health`)).status, 200);
  assert.equal((await fetch(`${app.base}/ready`)).status, 503);
  assert.equal((await app.post(env.WEBHOOK_SECRET)).status, 503);
  assert.equal(app.updates.length, 0);
  assert.ok(app.logs.every(line => !/registered|ready/i.test(line)));
});

test('registers HTTPS URL with independent secret and authenticates before handleUpdate', async t => {
  const app = await boot(t);
  assert.equal(await app.runtime.registration, 'registered');
  assert.deepEqual(app.registrations, [['https://backend.example/bot/webhook', { secret_token: env.WEBHOOK_SECRET }]]);
  assert.equal((await fetch(`${app.base}/ready`)).status, 200);
  for (const secret of [undefined, 'wrong', env.BOT_TOKEN]) assert.equal((await app.post(secret, 'not json')).status, 403);
  assert.equal(app.updates.length, 0);
  assert.equal((await app.post(env.WEBHOOK_SECRET)).status, 200);
  assert.deepEqual(app.updates, [{ update_id: 1 }]);
  assert.ok(app.logs.every(line => !line.includes(env.BOT_TOKEN) && !line.includes(env.WEBHOOK_SECRET)));
});

test('registration rejection is a distinct failed state and never ready', async t => {
  for (const register of [async () => false, async () => { throw new Error(`${env.BOT_TOKEN} ${env.WEBHOOK_SECRET}`); }]) {
    const app = await boot(t, {}, register);
    assert.equal(await app.runtime.registration, 'registration_failed');
    assert.equal((await fetch(`${app.base}/ready`)).status, 503);
    assert.equal((await app.post(env.WEBHOOK_SECRET)).status, 503);
    assert.equal(app.updates.length, 0);
    assert.ok(app.logs.some(line => line.includes('registration failed')));
    assert.ok(app.logs.every(line => !line.includes(env.BOT_TOKEN) && !line.includes(env.WEBHOOK_SECRET)));
    await app.runtime.close();
    assert.equal(app.runtime.state, 'closed');
  }
});

test('late registration cannot mark a closed server ready', async t => {
  let complete;
  const pending = new Promise(resolve => { complete = resolve; });
  const app = await boot(t, {}, () => pending);
  assert.equal(app.runtime.state, 'registering');
  assert.equal((await fetch(`${app.base}/ready`)).status, 503);
  await app.runtime.close();
  complete(true);
  assert.equal(await app.runtime.registration, 'closed');
  assert.equal(app.runtime.state, 'closed');
});

test('JSON, update shape, size, and handler failure use explicit HTTP responses', async t => {
  const app = await boot(t, {}, async () => true, async () => { throw new Error(env.BOT_TOKEN); });
  await app.runtime.registration;
  assert.equal((await app.post(env.WEBHOOK_SECRET, '{}', 'text/plain')).status, 415);
  assert.equal((await app.post(env.WEBHOOK_SECRET, 'broken')).status, 400);
  assert.equal((await app.post(env.WEBHOOK_SECRET, '{}')).status, 400);
  assert.equal((await app.post(env.WEBHOOK_SECRET, '{"update_id":-1}')).status, 400);
  assert.equal((await app.post(env.WEBHOOK_SECRET, JSON.stringify({ update_id: 2, padding: 'x'.repeat(1024 * 1024) }))).status, 413);
  assert.equal(app.updates.length, 0);
  assert.equal((await app.post(env.WEBHOOK_SECRET)).status, 500);
  assert.equal(app.updates.length, 1);
  assert.ok(app.logs.every(line => !line.includes(env.BOT_TOKEN)));
});

test('necessary configuration is validated without reflecting credentials', () => {
  for (const invalid of [
    { BOT_TOKEN: '' }, { WEBHOOK_SECRET: '' }, { WEBHOOK_SECRET: 'bad value' },
    { WEBHOOK_URL: 'http://backend.example' }, { WEBHOOK_URL: '/bot/webhook' },
    { WEBHOOK_URL: 'https://user:password@backend.example' }, { WEBHOOK_URL: 'https://backend.example/path' },
    { MINI_APP_URL: 'http://app.example' }, { PORT: 'abc' }, { PORT: '0' }, { PORT: '65536' }, { PORT: '3000.5' },
  ]) assert.throws(() => readConfig({ ...env, ...invalid }), error => !error.message.includes(env.BOT_TOKEN) && !error.message.includes(env.WEBHOOK_SECRET));
  assert.equal(readConfig({ ...env, WEBHOOK_URL: '' }).webhookUrl, null);
});
