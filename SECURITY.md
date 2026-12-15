# Security and privacy

This project separates a **browser renderer** from a **server authority**. Sharing the public source must never require sharing an account database, a bot token or a personal recap.

## Boundary checklist

- Keep credentials in the server's secret manager. Never embed them in an HTML page, bot URL, screenshot, test fixture, exported poster or commit. Ignored files are not a security boundary.
- Verify Telegram launch integrity and age before any user lookup. Use only the verified ID and the correct tenant. Recheck account status, consent, data retention and field-level permissions on the server.
- Treat raw `initData` as a short-lived bearer credential. Do not retain it in logs, URL parameters, analytics, local storage or error reports. The sample verifies freshness but does **not** prevent replay inside the configured time window. Use an appropriate one-time exchange or session policy if needed.
- Supply data only to the authorized owner. Minimize it before serialization. A CSS rule, a hidden chapter and Shadow DOM are not access controls. `normalizeRecap` projects known fields; it cannot detect private information inside arbitrary allowed strings.
- Send only the date precision needed. Omit `dates` for month-only analytics. Omit `firstDay` and the streak's date pair as well if boundaries are private. Aggregated counts can still reveal behavior.
- Keep the data endpoint read-only, scoped, rate-limited, HTTPS-only and `no-store` through every proxy. The sample does not provide production TLS, account policy, persistent storage, request throttling, auditing or a deployment platform.
- Keep user content out of HTML. The built-in renderer uses plain text. Media is disabled by default; only enable it for authorized content. Do not use a resolver that passes through arbitrary URLs. Permit trusted, non-redirecting asset paths and enforce a restrictive `img-src` policy. Same-origin URLs do **not** in themselves enforce ownership.
- Host callbacks run with host privileges. Never evaluate code or CSS from the recap. The host should set its own CSP. The demo has no network dependencies; the Telegram client loads the official Telegram script. Test CSP additions in the real target clients.
- The share poster defaults to off. Only approved numerical totals and the reporting period enter the PNG. The image is generated locally on request. Do not auto-upload or broadcast it. Other client screenshots or user-controlled captures cannot be prevented by these settings.
- Do not use the generated demo HTML as a template for pre-embedding private data. A standalone file can be copied by anyone who receives it.

## Reporting problems

Do not post credentials, private launch data or identifiable screenshots in an issue. For sensitive problems contact the maintainer privately using a verified channel. If a repository offers private vulnerability reporting, use that option. Provide a minimal synthetic example, affected version and expected behavior. Rotate exposed secrets promptly through their issuing service.

See the [Telegram guide](docs/TELEGRAM.md) and [input contract](docs/API.md) for precise defaults and example limits.
