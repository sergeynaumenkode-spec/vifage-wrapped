# Player and data reference

[Overview](../README.md) · [Telegram](TELEGRAM.md) · [Security](../SECURITY.md)

## Data flow

```text
authorised owner → host aggregation → normalizeRecap → JSON → mountWrapped
                                                          ├─ private recap
                                                          └─ posterData → PNG, on click
```

The browser renderer is a regular ES module. Serve `src/` intact so relative imports work. It has no Telegram dependency, global stylesheet, external font, storage or analytics. It does not retrieve the statistics for you. The host can load them however it normally authenticates the viewer.

```js
import { mountWrapped } from './src/player.js';
import { normalizeRecap, summarizeDays, readPeriod, storyOrder, posterData } from './src/core.js';
```

Use modern browsers with ES modules, Shadow DOM, CSS container queries, Pointer Events, `inert`, Intl and Canvas 2D. No WebGL required. The demo uses viewport units; an embedded viewer can use any explicit CSS height.

## Methods and options

`mountWrapped(element, rawData, options = {})` replaces the contents of a **dedicated** element. Mounting twice through this module replaces the previous player and unregisters its motion listener. One page can have multiple independent containers. Data is normalized before mounting; invalid fields throw a `TypeError` with a field name, not the original value. Treat input as immutable and remount on period or owner changes.

| Option | Default | Details |
| --- | --- | --- |
| `locale` | `'ru'` | `'ru'` or `'en'`. Custom titles and descriptions are provided by the host in the desired language. |
| `brand` | `'vifage'` | Plain header label, at most 20 Unicode code points. The built-in export uses the standard vifage label, not arbitrary host text. |
| `reducedMotion` | `false` | Start with reduced motion. A system preference for reduced motion takes precedence. The chapter menu can reduce motion during playback. |
| `resolveMedia(ref)` | unset | Synchronous, trusted resolver. Return an approved image URL or `null`. See Media below. |
| `onChange({index,id,total})` | unset | Runs on mount and each successful navigation. Never passed the raw recap. |
| `onExport(blob, filename)` | browser download | Optional async replacement for local saving. The host receives PNG bytes only on explicit request. |
| `onClose()` | unset | Show a close button and handle Escape outside the menu. The host owns navigation and cleanup. |
| `nonce` | unset | Nonce for the injected Shadow DOM style element. Configure and test your host CSP, including dynamic inline CSS properties. |

The returned handle exposes:

- `index` and `scene`: current zero-based offset and stable chapter ID.
- `scenes`: a copy of the active ID list. Optional chapters change offsets.
- `go('calendar')`, `go(2)`, `next()`, `prev()`: return false for missing destinations or a destroyed player. The visible replay button resets card state.
- `focus()`: opt into keyboard focus after opening a host dialog.
- `destroy()`: release the host element, cached artwork and motion listener. Safe to repeat.

The player does not auto-advance. Use horizontal swipes, visible buttons, a chapter menu or ← / →. Home / End navigate to the first / last chapter when the player has focus. Escape closes the chapter menu first. The calendar exposes alternatives to its small bar targets; the same values appear as text. English and Russian are selected per player.

## Input v1

The [JSON Schema](../schema.json) describes the strict wire shape (Draft 2020-12). `normalizeRecap` also checks calendar semantics, ranges, some cross-field constraints and privacy. It strips unused keys and fields disabled by privacy rather than returning them. Schema validation is stricter for unknown keys; the two checks are complementary. Set policy on the **trusted server**, not from a browser request.

```json
{
  "version": 1,
  "period": { "start": "2026-03-01", "end": "2026-05-20" },
  "name": "Mika",
  "firstDay": "2026-03-04",
  "months": [3, 5, 6],
  "activeDays": 14,
  "streak": { "length": 4, "start": "2026-04-29", "end": "2026-05-02" },
  "cards": {
    "received": 39,
    "distinct": 14,
    "items": [
      { "title": "Moon garden", "subtitle": "Orbit 01", "detail": "First in the set" }
    ],
    "rarest": { "title": "Solar flare", "subtitle": "Limited edition" }
  },
  "rank": { "place": 42, "total": 900, "label": "Card collectors" },
  "highlights": [
    { "title": "Favourite game", "value": "Constellations", "detail": "Eight rounds" }
  ],
  "privacy": { "name": true, "rank": true, "images": false, "export": true }
}
```

### Dates and totals

Only `version:1` and `period` are required. Dates are real `YYYY-MM-DD` calendar days in a single year from 1000 to 9999, both endpoints included. Convert timestamps to a consistent reporting timezone on the server before bucketing. The core compares calendar days with UTC day arithmetic to avoid daylight-saving shifts. No automatic timezone guessing.

Choose **one** activity input strategy:

1. `dates`: the entire set of active days in the period, up to 366 entries. Sort and deduplicate on the server if you have more events. The core sorts and deduplicates, derives the first day, monthly counts, total and longest continuous streak (earliest on ties). This enables the detailed calendar grid. Do not send daily data if a summary is sufficient.
2. Aggregates: optional `firstDay`, `activeDays`, `months`, `streak`. A month entry is **active days**, not messages. Supply exactly one entry per included calendar month, starting with the month of `period.start`. For Jan–Nov use 11 values and `end` in November. `0` means inactive; `null` means unknown. Known counts cannot exceed the number of days inside the clipped month. Complete months imply the active total. An incomplete list of values with nulls does not imply a total. A streak has integer `length`, and optionally **both** dates, spanning exactly that length. Do not invent streaks from monthly totals.

`summarizeDays(period, iterableOfDates)` accepts an iterable of date strings, including duplicate days, and returns `{dates,activeDays,months,streak,firstDay?}`. This is a useful server-side reducer. `readPeriod(period)` returns the start, end, year, zero-based first month, array of month capacities and inclusive day count.

### Data-dependent chapters

`storyOrder(rawData)` returns the chapter IDs, also available via `player.scenes`.

| ID | Trigger | Notes |
| --- | --- | --- |
| `cover` | Always | Turn the locally rendered sculpture. The seed uses monthly or aggregate counters; it is decorative, not a unique identifier. |
| `first` | `firstDay` | First active day within the period, not the account creation date. |
| `calendar` | Active total or any known month | Select a month, inspect the peak or see a grid if exact days were supplied. |
| `streak` | Positive longest streak | Counts consecutive calendar days across month boundaries. |
| `album` | Counts or nonempty items | Up to 24 representative cards; the item list is not used as a total. |
| `rare` | `cards.rarest` | Face-down until clicked. Rarity is a host decision: the player never infers it. |
| `rank` | Opted-in rank | `place` is positive and cannot exceed optional `total`. Optional `label` names the cohort. |
| `highlight:0` … `highlight:7` | Host-supplied metrics | Each has a `title`, `value` (short string or nonnegative integer), optional `detail` and `image`. |
| `empty` | No other data chapters | Friendly fallback, no made-up metrics. |
| `final` | Always | Recap and optional PNG. |

Counts are nonnegative safe integers; `distinct` cannot exceed `received`. Each card needs a title; `subtitle`, `detail`, `image` and `backImage` are optional. Limits: 48 characters for display name or textual metric value, 72 for titles, 64 for subtitles and rank label, 180 for a detail, 1,024 for a media reference. Keep mobile copy shorter where possible.

## Privacy and media

`privacy` defaults to:

```json
{ "name": false, "rank": false, "images": false, "export": false, "cards": true, "highlights": true }
```

Disable `cards` and/or `highlights` to omit these sections before sending. Handle activity consent separately by omitting the activity fields. A hidden name does not sanitize arbitrary text: never embed personal details in a title or a highlight.

Images require `privacy.images: true`. By default only relative paths on the host's HTTP(S) origin are used. Paths resolve against the document URL, not the module file. A missing, rejected or broken image falls back to local artwork. A custom resolver may opt into off-origin HTTPS. Map opaque asset keys to trusted paths and do not pass through arbitrary strings:

```js
const assets = new Map([['moon', '/media/moon.webp']]);
const options = { resolveMedia: key => assets.get(key) ?? null };
```

The host must authorize the actual image request; the player does not add custom auth headers. See [the security guide](../SECURITY.md).

## Export

`posterData(rawData)` returns null unless export is enabled and at least one approved metric exists. Otherwise the snapshot contains the period and pairs for active days, streak length, received and distinct card counts. It never includes names, rank, calendar dates, card labels, personal photos or custom chapter text. It is not a screenshot. Images do not enter the poster canvas.

The final chapter can create a **1080 × 1350 PNG** on demand. Some embedded WebViews do not implement browser downloads. Use `onExport` for native save UI and keep export off until the flow is verified. The module does not upload the image to a server, publish it, or send messages.
