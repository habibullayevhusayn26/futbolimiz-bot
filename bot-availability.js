const disabledMessage = 'Работа сервиса временно приостановлена в связи с неоплатой ежемесячного обслуживания VPS-сервера. После поступления оплаты доступ к сервису будет восстановлен. Приносим извинения за временные неудобства.';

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
    const isMiniAppApiRequest = req.path === '/api/mini-app' ||
      req.path.startsWith('/api/mini-app/');
    if (isEnabled() || !isMiniAppApiRequest) return next();
    return res.status(503).json({ ok: false, error: disabledMessage });
  };
}

module.exports = {
  createBotAvailabilityMiddleware,
  createMiniAppAvailabilityMiddleware,
  disabledMessage
};
