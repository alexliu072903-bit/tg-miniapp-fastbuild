export function httpsUrl(value, name, { originOnly = false } = {}) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`${name} must be an absolute HTTPS URL`); }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || url.search || (originOnly && url.pathname !== '/')) {
    throw new Error(`${name} must be an HTTPS ${originOnly ? 'origin' : 'URL without query or fragment'}`);
  }
  return originOnly ? url.origin : url.href;
}

export function readConfig(env) {
  if (typeof env.BOT_TOKEN !== 'string' || !/^\d+:[A-Za-z0-9_-]+$/.test(env.BOT_TOKEN)) {
    throw new Error('BOT_TOKEN is required and must have BotFather token syntax');
  }
  const secret = env.WEBHOOK_SECRET;
  if (typeof secret !== 'string' || !/^[A-Za-z0-9_-]{1,256}$/.test(secret) || secret === env.BOT_TOKEN) {
    throw new Error('WEBHOOK_SECRET must be an independent 1–256 character secret using letters, digits, _ or -');
  }
  const portText = env.PORT ?? '3000';
  if (!/^\d+$/.test(String(portText)) || Number(portText) < 1 || Number(portText) > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535');
  }
  return {
    token: env.BOT_TOKEN,
    secret,
    port: Number(portText),
    miniAppUrl: httpsUrl(env.MINI_APP_URL, 'MINI_APP_URL'),
    webhookUrl: env.WEBHOOK_URL?.trim() ? `${httpsUrl(env.WEBHOOK_URL.trim(), 'WEBHOOK_URL', { originOnly: true })}/bot/webhook` : null,
  };
}
