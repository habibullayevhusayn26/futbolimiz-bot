const disabledMessage = 'Bot vaqtincha o‘chirilgan. VPS serverining oylik hosting to‘lovi amalga oshirilgach, xizmat qayta yoqiladi.';

function isStartCommand(text) {
  return /^\/start(?:@\w+)?(?:\s|$)/i.test(text || '');
}

function isAdminCommand(text) {
  return /^\/admin(?:@\w+)?(?:\s|$)/i.test(text || '');
}

function createBotAvailabilityMiddleware({ isEnabled, isOwner }) {
  return async (ctx, next) => {
    if (isEnabled()) return next();

    const callbackData = ctx.callbackQuery?.data;
    if (isOwner(ctx) && (
      isStartCommand(ctx.message?.text) ||
      isAdminCommand(ctx.message?.text) ||
      callbackData === 'admin:panel' ||
      callbackData === 'admin:bot_toggle'
    )) {
      return next();
    }

    if (isStartCommand(ctx.message?.text)) return ctx.reply(disabledMessage);
    if (ctx.callbackQuery) {
      return ctx.answerCbQuery('Bot vaqtincha o‘chirilgan.', { show_alert: true });
    }
  };
}

function createMiniAppAvailabilityMiddleware({ isEnabled }) {
  return (req, res, next) => {
    const isMiniAppRequest = req.path === '/mini-app' ||
      req.path.startsWith('/mini-app/') ||
      req.path === '/api/mini-app' ||
      req.path.startsWith('/api/mini-app/');
    if (isEnabled() || !isMiniAppRequest) return next();
    return res.status(503).json({ ok: false, error: 'Bot vaqtincha o‘chirilgan.' });
  };
}

module.exports = {
  createBotAvailabilityMiddleware,
  createMiniAppAvailabilityMiddleware,
  disabledMessage
};
