const assert = require('node:assert/strict');
const test = require('node:test');
const {
  createBotAvailabilityMiddleware,
  createMiniAppAvailabilityMiddleware,
  disabledMessage
} = require('./bot-availability');

function createContext({ userId = 2, text, callbackData } = {}) {
  const calls = [];
  return {
    calls,
    ctx: {
      from: { id: userId },
      message: text ? { text } : undefined,
      callbackQuery: callbackData ? { data: callbackData } : undefined,
      reply: async (message) => calls.push(['reply', message]),
      answerCbQuery: async (...args) => calls.push(['answerCbQuery', ...args])
    }
  };
}

test('shows the hosting notice on /start while disabled without running bot features', async () => {
  const { ctx, calls } = createContext({ text: '/start payload' });
  let continued = false;
  const middleware = createBotAvailabilityMiddleware({
    isEnabled: () => false,
    isOwner: () => false
  });

  await middleware(ctx, async () => { continued = true; });

  assert.deepEqual(calls, [['reply', disabledMessage]]);
  assert.equal(continued, false);
});

test('allows only the configured owner to open and toggle the admin panel while disabled', async () => {
  const middleware = createBotAvailabilityMiddleware({
    isEnabled: () => false,
    isOwner: (ctx) => ctx.from.id === 1
  });

  for (const update of [
    createContext({ userId: 1, text: '/admin' }),
    createContext({ userId: 1, text: '/start' }),
    createContext({ userId: 1, callbackData: 'admin:bot_toggle' })
  ]) {
    let continued = false;
    await middleware(update.ctx, async () => { continued = true; });
    assert.equal(continued, true);
  }
});

test('blocks non-owner admin callbacks while disabled', async () => {
  const { ctx, calls } = createContext({ callbackData: 'admin:bot_toggle' });
  let continued = false;
  const middleware = createBotAvailabilityMiddleware({
    isEnabled: () => false,
    isOwner: () => false
  });

  await middleware(ctx, async () => { continued = true; });

  assert.equal(continued, false);
  assert.deepEqual(calls, [['answerCbQuery', 'Bot vaqtincha o‘chirilgan.', { show_alert: true }]]);
});

test('blocks Mini App APIs while preserving the UI and infrastructure routes', () => {
  let enabled = false;
  const middleware = createMiniAppAvailabilityMiddleware({ isEnabled: () => enabled });
  const response = {
    statusCode: 0,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  let continued = 0;

  middleware({ path: '/api/mini-app/scoreboard' }, response, () => { continued += 1; });
  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.body, { ok: false, error: disabledMessage });

  middleware({ path: '/health' }, response, () => { continued += 1; });
  middleware({ path: '/mini-app/' }, response, () => { continued += 1; });
  assert.equal(continued, 2);

  enabled = true;
  middleware({ path: '/api/mini-app/scoreboard' }, response, () => { continued += 1; });
  assert.equal(continued, 3);
});
