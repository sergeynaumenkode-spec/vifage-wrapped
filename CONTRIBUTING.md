# Development guide

Contributions to this project are made under the MIT license. Do not contribute third-party art, real account histories or credentials.

## Reproduce the demo

From the repository root with Node.js 20+:

```sh
npm test
npm run build
npm start
```

Open http://127.0.0.1:4173/. Set `PORT` to use another loopback port. No dependency install is needed. Stop with Ctrl+C. To check for timezone bugs, run `TZ=Pacific/Honolulu npm test` on a POSIX shell. On PowerShell, set `$env:TZ = 'Pacific/Honolulu'` first.

Tests use synthetic data. The SQLite integration uses `:memory:` and skips if `node:sqlite` is unavailable. Use Node 22.13+ for that path. The preview and Telegram tests bind to random loopback ports. They do not call the Telegram network or read a bot token.

## Optional browser check

If you want automated UI coverage, use a separate development checkout and install [Playwright](https://playwright.dev/docs/library) as a local test tool. This is not a runtime dependency.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run build
node tests/browser.cjs
```

Use `CHROMIUM_PATH` to select an already-installed compatible local Chromium. Optionally point `WRAPPED_SCREENSHOTS` at an empty directory outside this repository. Screenshots are generated from fictional data only. Do not commit browser binaries or machine-specific paths.

The check exercises the actual demo, five viewport sizes, chapter navigation, native download, alternate datasets, hostile text handling, remounting the standalone build, and a simulated Telegram launch. The Telegram SDK request is intercepted with a local synthetic fixture. It complements manual tests on iOS/Android Telegram; a desktop browser run is not a substitute for testing an embedded client.

## How to change the project

- **New bot metrics:** prefer an additional `highlights` item. No renderer fork needed.
- **New source:** map a scoped aggregate to the v1 JSON shape in a separate adapter. Do not make the core aware of a service's token, tables or endpoint.
- **New chapter:** update `storyOrder`, the renderer and both language dictionaries. Decide what happens for unknown, zero and hidden values. Never add a new poster field implicitly.
- **Data contract:** keep `schema.json` and `src/core.js` aligned. Add positive and negative test cases for every constraint. A breaking wire change needs a new version.
- **Language:** maintain both entries in `src/i18n.js`, localized demo strings, date formats and plural tests. Titles from the host are not machine translated.
- **Styles and art:** keep CSS scoped to the player. Avoid external font/image requests. Recheck narrow phones, large text, focus visibility, color contrast, touch targets and reduced motion.
- **Build:** `tools/build.js` is intentionally a small closed-list packer, not a general JavaScript parser. Use single-line named imports and exported functions or constants. List new modules in dependency order and update both HTTP file allowlists. Rebuild and test the offline HTML after each change.

## Before sharing changes

1. Run the tests and open the built HTML with networking disabled. Inspect all three examples in both languages.
2. Check keyboard navigation, swipes, month selection, card reverses, missing images, replay and repeated mount/destroy.
3. Inspect the exported PNG for accidental personal content. Confirm that export is absent by default.
4. For a Telegram change, check rejection of stale or unsigned data and owner isolation. Never paste an authentic launch string into a test or ticket.
5. Review the complete diff, including screenshots and hidden files. Keep only source, intentional synthetic assets and docs. Do not add analytics, production URLs, user records or claims of adoption.

[API](docs/API.md) · [Telegram](docs/TELEGRAM.md) · [Security](SECURITY.md)
