import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { readConfig } from './config.js';
import { createBot } from './bot.js';

const MAX_BODY_BYTES = 1024 * 1024;
const json = (res, status, payload) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
};
function validSecret(header, expected) {
  if (typeof header !== 'string') return false;
  const supplied = Buffer.from(header);
  const secret = Buffer.from(expected);
  return supplied.length === secret.length && timingSafeEqual(supplied, secret);
}

// Public startup entry. Tests replace only the Telegram client, never the HTTP path.
export async function startBackend({ env = process.env, botFactory = createBot, host = '0.0.0.0', listenPort, log = console.log } = {}) {
  const config = readConfig(env);
  const bot = await botFactory(config);
  let state = 'starting';
  const server = createServer(async (req, res) => {
    if (req.method === 'GET' && (req.url === '/health' || req.url === '/ready')) {
      return json(res, req.url === '/ready' && state !== 'registered' ? 503 : 200, { status: state });
    }
    if (req.method !== 'POST' || req.url !== '/bot/webhook') return json(res, 404, { error: 'not_found' });
    if (!validSecret(req.headers['x-telegram-bot-api-secret-token'], config.secret)) return json(res, 403, { error: 'forbidden' });
    if (state !== 'registered') return json(res, 503, { error: 'webhook_not_ready', status: state });
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return json(res, 415, { error: 'json_required' });
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) chunks.length = 0;
        else chunks.push(chunk);
      }
      if (size > MAX_BODY_BYTES) return json(res, 413, { error: 'body_too_large' });
      let update;
      try { update = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
      catch { return json(res, 400, { error: 'invalid_json' }); }
      if (!update || typeof update !== 'object' || Array.isArray(update) || !Number.isSafeInteger(update.update_id) || update.update_id < 0) {
        return json(res, 400, { error: 'invalid_update' });
      }
      await bot.handleUpdate(update);
      return json(res, 200, { ok: true });
    } catch {
      // Telegram errors can contain credentials or request URLs. Never log them.
      log('[bot] update handling failed');
      if (!res.headersSent) json(res, 500, { error: 'update_failed' });
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(listenPort ?? config.port, host, () => { server.removeListener('error', reject); resolve(); });
  });
  state = config.webhookUrl ? 'registering' : 'listening_unconfigured';
  log(config.webhookUrl ? '[server] listening; registering webhook' : '[server] listening; webhook not configured');
  const registration = (async () => {
    if (!config.webhookUrl) return state;
    try {
      const result = await bot.telegram.setWebhook(config.webhookUrl, { secret_token: config.secret });
      if (result !== true) throw new Error('registration rejected');
      if (state !== 'closed') { state = 'registered'; log('[bot] webhook registered'); }
    } catch {
      if (state !== 'closed') { state = 'registration_failed'; log('[bot] webhook registration failed; service not ready'); }
    }
    return state;
  })();
  server.once('close', () => { state = 'closed'; });
  return {
    server,
    registration,
    get state() { return state; },
    async close() {
      state = 'closed';
      if (!server.listening) return;
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let runtime;
  try {
    runtime = await startBackend();
    for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => runtime.close().catch(() => { process.exitCode = 1; }));
    if (await runtime.registration === 'registration_failed') {
      await runtime.close();
      process.exitCode = 1;
    }
  } catch {
    // Do not print an exception that could contain the Bot token or secret.
    console.error('[server] startup failed; check required HTTPS URLs, token, secret, port, and network configuration');
    if (runtime) await runtime.close();
    process.exitCode = 1;
  }
}
