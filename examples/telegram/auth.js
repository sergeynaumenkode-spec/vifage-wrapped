// Node ONLY. Never import this file into a Mini App or log the supplied auth data.
import { createHmac, timingSafeEqual } from 'node:crypto';

function reject() { throw new Error('Invalid Telegram launch'); }
const mac = (key, value) => createHmac('sha256', key).update(value).digest();

// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export function verifyInitData(raw, botToken, {
  now = Math.floor(Date.now()/1000), maxAge = 300, skew = 30
} = {}) {
  if (typeof botToken !== 'string' || !botToken.trim() || typeof raw !== 'string' ||
      !raw.length || raw.length > 16_384 || !Number.isSafeInteger(now) ||
      !Number.isSafeInteger(maxAge) || maxAge < 1 || !Number.isSafeInteger(skew) || skew < 0) reject();
  const data = new URLSearchParams(raw);
  const fields = new Map();
  for (const [k,v] of data) {
    if (!/^[a-z0-9_]+$/.test(k) || /[\r\n]/.test(v) || fields.has(k)) reject();
    fields.set(k, v);
  }
  const supplied = fields.get('hash');
  if (!supplied || !/^[0-9a-f]{64}$/i.test(supplied)) reject();
  fields.delete('hash'); // Bot-token HMAC includes "signature" when present.
  const text = [...fields.keys()].sort().map(k => k + '=' + fields.get(k)).join('\n');
  const expected = mac(mac('WebAppData', botToken), text);
  if (!timingSafeEqual(expected, Buffer.from(supplied,'hex'))) reject();
  const epoch = fields.get('auth_date');
  if (!/^\d{1,12}$/.test(epoch) || now - Number(epoch) > maxAge || Number(epoch) - now > skew) reject();
  let user;
  try { user = JSON.parse(fields.get('user')); } catch { reject(); }
  if (!Number.isSafeInteger(user?.id) || user.id < 1) reject();
  return { userId: String(user.id), authDate: Number(epoch) };
}

// Send the resulting keyboard in a private bot conversation only.
export function wrappedKeyboard(url, label = 'Мои итоги') {
  const target = new URL(url);
  if (target.protocol !== 'https:' || target.username || target.password) {
    throw new TypeError('Expected an HTTPS Mini App URL without embedded credentials');
  }
  return { inline_keyboard: [[{ text:label, web_app:{url:target.href} }]] };
}

// For an existing grammY bot: register once, before the catch-all handler.
export function registerWrapped(bot, {url, label='Мои итоги', message='Посмотри свои итоги года.'}) {
  const reply_markup = wrappedKeyboard(url, label);
  return bot.command('wrapped', async ctx => {
    if (ctx.chat?.type !== 'private') return;
    return ctx.reply(message, { reply_markup });
  });
}
