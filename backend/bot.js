export async function createBot(config) {
  const { Telegraf } = await import('telegraf');
  const bot = new Telegraf(config.token);
  bot.command('start', async ctx => {
    const russian = ctx.from?.language_code?.toLowerCase().startsWith('ru');
    await ctx.reply(russian ? 'Откройте приложение.' : 'Open the Mini App.', {
      reply_markup: { inline_keyboard: [[{
        text: russian ? 'Открыть' : 'Open App',
        web_app: { url: config.miniAppUrl },
      }]] },
    });
  });
  return bot;
}
