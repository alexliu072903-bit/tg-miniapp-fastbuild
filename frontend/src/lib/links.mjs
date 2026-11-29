// Configure the corresponding Main Mini App or named app in BotFather first.
export function buildMiniAppLink({ botUsername, kind = 'main', appName, startParameter = '' }) {
  if (typeof botUsername !== 'string' || !/^[A-Za-z0-9_]+bot$/i.test(botUsername)) throw new Error('Use a BotFather bot username without @');
  if (!['main', 'named'].includes(kind)) throw new Error('Choose main or named');
  if (kind === 'named' && (typeof appName !== 'string' || !/^[A-Za-z0-9_]+$/.test(appName))) throw new Error('A named Mini App needs its BotFather short name');
  if (typeof startParameter !== 'string') throw new Error('startParameter must be a string');
  const path = kind === 'named' ? `/${encodeURIComponent(appName)}` : '';
  return `https://t.me/${encodeURIComponent(botUsername)}${path}?startapp${startParameter ? `=${encodeURIComponent(startParameter)}` : ''}`;
}
