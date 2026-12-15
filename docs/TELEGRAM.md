# Telegram integration

[Overview](../README.md) · [Русский старт](RU.md) · [JSON contract](API.md) · [Security](../SECURITY.md)

Use the short path if you already have an authenticated Mini App. Otherwise the included Node example shows the full private-chat launch.

## A. Already have a Mini App?

1. Keep the existing authenticated route and asset authorization. Do not add a competing bot process or a second sign-in.
2. Reduce the authenticated owner's data into the [v1 shape](API.md). Run `normalizeRecap` server-side when using JavaScript; otherwise enforce the same allowlist in your server language.
3. Return only permitted data with `Cache-Control: private, no-store`. Never load a requested owner from a public query parameter.
4. Mount `src/player.js` into a dedicated container. Call `player.destroy()` when the route closes. Use `onClose` or an existing back button, and `onExport` if the host handles saving.
5. Test on a synthetic account with photos allowed, photos blocked, zero activity and a partial period. Roll out behind a host feature flag and retain the prior viewer until verified.

## B. A new private-chat flow

```text
/wrapped → private inline button → HTTPS Mini App
  → POST /api/wrapped {initData} → verify on server
  → loadRecap(verifiedUserId) → minimize JSON → player
```

### 1. Register the command

If your bot already uses [grammY command handlers](https://grammy.dev/guide/commands), register this **before** its catch-all handler. Do not start a second polling loop.

```js
import { registerWrapped } from './examples/telegram/auth.js';

registerWrapped(bot, {
  url: 'https://recap.example.org/',
  label: 'My year',
  message: 'Open your recap in this private chat.'
});
```

Replace the hostname with your own trusted HTTPS origin. The helper ignores groups. To use another bot library, send a normal message only in a private bot conversation with this `reply_markup`:

```json
{
  "inline_keyboard": [[
    { "text": "My year", "web_app": { "url": "https://recap.example.org/" } }
  ]]
}
```

In Node you can generate that object with `wrappedKeyboard(url, label)`. See the [Telegram InlineKeyboardButton reference](https://core.telegram.org/bots/api#inlinekeyboardbutton). Do not use a plain keyboard button for this example: its launch data semantics differ.

### 2. Serve the Mini App

For a **fictional** check using an existing test bot, put its token in the server's secret manager as `BOT_TOKEN`. Set `WRAPPED_EXAMPLE=1` in that server process only and run:

```sh
npm run telegram
```

The example binds to `127.0.0.1:8789`. It refuses to start without both settings. Terminate TLS at your own reverse proxy and route the entire **dedicated** origin to this listener. The example uses absolute paths from the origin root. Do not expose a source directory or arbitrary filesystem path. Configure a request size limit, timeouts, rate limits and logs that exclude all credentials and request bodies. Disable proxy caching for private data.

The verified test path returns **identical fictional data** to every authenticated user. It is not a database connection. The real visitor flow is:

- [index.html](../examples/telegram/index.html) loads Telegram's official Mini App script before [client.js](../examples/telegram/client.js).
- The client checks for nonempty raw `Telegram.WebApp.initData` and posts only that launch string to `/api/wrapped`. No storage or token in the browser.
- [auth.js](../examples/telegram/auth.js) verifies the signed fields and expiry. [server.js](../examples/telegram/server.js) calls the loader with the verified ID and returns a minimized response. Unverified requests never trigger lookups.
- The example client uses the Russian UI. Change the HTML language, loading/error text, keyboard copy and player locale together for another language.

### 3. Replace the test loader

Your app can provide its own asynchronous function. Use a server-only entry point:

```js
import { createTelegramApp } from './examples/telegram/server.js';
import { fromAggregate } from './examples/telegram/adapter.js';

export function startRecapServer(repository, botToken, period) {
  return createTelegramApp({
    botToken,
    async loadRecap(verifiedUserId) {
      // Your repository must enforce ownership, tenant and consent.
      const row = await repository.forOwner(verifiedUserId, period);
      if (!row) return null;
      return fromAggregate({
        period,
        days: row.uniqueActiveDays,  // ISO calendar dates, not message bodies
        received: row.totalCards,
        distinct: row.uniqueCards,
        allowExport: row.canSave === true
      });
    }
  }).listen(8789, '127.0.0.1');
}
```

`repository.forOwner` is a host interface you implement. This helper removes daily dates after aggregation and keeps month counts, first day and streak boundaries. If you prefer a daily grid or extra chapters, return your own fully authorized v1 object. `null` gives a not-found response. The example server does not host user photos; if needed, add your own protected same-origin media endpoint.

### 4. Optional SQLite example

[adapter.js](../examples/telegram/adapter.js) includes a parameterized synchronous adapter. The example expects an **already authorized**, single-tenant database with tables shaped like this:

```sql
CREATE TABLE activity_days (
  owner_id TEXT NOT NULL, day TEXT NOT NULL,
  PRIMARY KEY(owner_id, day)
);
CREATE TABLE awards (
  owner_id TEXT NOT NULL, day TEXT NOT NULL, card_id TEXT NOT NULL
);
CREATE INDEX awards_owner_day ON awards(owner_id, day);
```

The host records calendar dates as `YYYY-MM-DD` in the same timezone. For a real service, aggregate over a consistent read snapshot, check consent before querying, and bound query costs. The SQL does not create, migrate or write to your database. The automated test uses an in-memory database only.

On Node 22.13+ with `node:sqlite` available:

```js
import { DatabaseSync } from 'node:sqlite';
import { sqliteLoader } from './examples/telegram/adapter.js';

const db = new DatabaseSync(process.env.RECAP_DB, { readOnly: true });
const load = sqliteLoader(db, { start:'2026-01-01', end:'2026-11-30' });
// Call load(verifiedUserId) after authorization inside your loadRecap function.
```

### 5. Verify the launch

Test the host against [Telegram's validation rules](https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app). The example implements **bot-token HMAC**, not third-party Ed25519 validation. It excludes only `hash`, sorts all other keys, checks the digest with constant-time comparison, and refuses duplicate fields, malformed IDs and stale or future timestamps. Default age limit: 300 seconds, future skew allowance: 30 seconds. A valid launch is not a permanent session or replay protection.

| Check | Expected |
| --- | --- |
| `npm test` | Local signed-fixture tests pass without talking to Telegram. |
| Open example URL outside Telegram | No personal data; the client asks for a bot launch. |
| Call API without valid current launch | 401 and zero database reads. |
| Send `/wrapped` in a group | The supplied handler does not reply. |
| Send `/wrapped` privately from two test accounts | Each sees only authorized data once the **real** adapter replaces demo mode. |
| Switch off photos, rank or export | Hidden fields do not cross the network; disabled options disappear. |
| Inspect the final PNG before sharing | Only period and permitted counts appear. |
| Close and reopen after expiration | A fresh Telegram launch is required. |

The included tests run locally. They do not prove a specific public domain, live Telegram bot, mobile client, proxy, CSP or native download flow is configured.
