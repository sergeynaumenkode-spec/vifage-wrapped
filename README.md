# vifage Wrapped

Turn a bot's activity totals into an interactive year in review. Pass one JSON object to a small browser player. No account, external assets, analytics SDK or runtime npm dependencies are required for the demo.

**[Русский старт](docs/RU.md) · [Telegram guide](docs/TELEGRAM.md) · [Player API and schema](docs/API.md) · [Privacy](SECURITY.md) · [Contributing](CONTRIBUTING.md)**

![The fictional Russian demo with a violet sculpture, a 2026 sticker and a Play recap button](docs/preview.png)

## Try it in under a minute

From a checkout, use Node.js 20+ (22.13+ for the optional SQLite example):

```sh
npm test
npm run build
npm start
```

Open **http://127.0.0.1:4173/**. Press Ctrl+C to stop the loopback server. No `npm install` is needed. Alternatively, open the generated **`dist/vifage-wrapped.html`** directly in a modern browser, even offline. The source `index.html` uses modules and needs HTTP.

1. Tap the sculpture. Its shape is drawn locally from activity counters.
2. Select a month, inspect the active-day grid, flip a collectible and reveal the rare card.
3. Save a 1080 × 1350 poster, switch between English and Russian, then try the anonymous and empty datasets.

All demo data is fictional. A host that supplies fewer fields gets fewer chapters, not invented numbers.

## Embed without Telegram

Copy `src/` beside this HTML and serve both over HTTP. Give the player a dedicated container with an explicit height.

```html
<div id="recap" style="height:85dvh;max-width:440px;margin:auto"></div>
<script type="module">
  import { mountWrapped } from './src/player.js';

  const player = mountWrapped(document.querySelector('#recap'), {
    version: 1,
    period: { start: '2026-03-01', end: '2026-03-31' },
    dates: ['2026-03-04', '2026-03-05', '2026-03-19'],
    cards: { received: 8, distinct: 6 },
    highlights: [{ title: 'Favourite series', value: 'Orbit' }]
  }, { locale: 'en', brand: 'Orbit' });

  // When your single-page app leaves this route, call player.destroy().
</script>
```

## Add `/wrapped` to a Telegram bot

For an **existing grammY** bot instance, register a private-chat button before any catch-all handler:

```js
import { registerWrapped } from './examples/telegram/auth.js';

registerWrapped(bot, {
  url: 'https://recap.example.org/',
  label: 'My year',
  message: 'Your year is ready.'
});
```

The button is only the entry point. Host the Mini App over HTTPS, verify `initData` on the server, and load totals using the **verified** owner. [The step-by-step guide](docs/TELEGRAM.md) includes the server, a parameterized SQLite adapter, a fictional test mode, and a launch checklist. The player also works inside an already authenticated Mini App without adding another bot or login.

## What is included

| Layer | Responsibility |
| --- | --- |
| [Core](src/core.js) · [JSON Schema](schema.json) | Inclusive reporting periods, leap years, gaps, unique activity dates, streaks, field minimization and poster allowlist. |
| [Player](src/player.js) · [art](src/art.js) | Touch and keyboard navigation, chapter menu, reduced motion, interactive calendar and flip cards. Procedural graphics, no GPU context required. |
| [Telegram](examples/telegram/) | Private-chat command, signed launch verification, owner-scoped adapter, browser client and example HTTP server. |
| [Demo](demo/) · [tools](tools/) | Three datasets, two languages, loopback preview and deterministic single-file demo. |
| [Tests](tests/) | Node unit/integration suite and optional browser smoke test. |

**Privacy:** identity, rank, media and download are opt-in. The PNG is drawn from aggregate counters only, not captured from the page. A host still needs to enforce access and consent on its server. See [the security notes](SECURITY.md).

**License:** [MIT](LICENSE). Install from source; this is not published to npm.
