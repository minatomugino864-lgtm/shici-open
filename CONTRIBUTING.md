# Contributing to Shici

Thanks for helping improve Shici. The project prioritizes careful resource
licensing, local data safety, and a distinctive learning experience over
feature count.

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright requires Chromium:

```bash
npx playwright install chromium
```

## Pull requests

- Keep changes focused and explain the user problem they solve.
- Add or update tests for behavior changes.
- Do not add telemetry, tracking, remote fonts, or a mandatory backend.
- Do not submit commercial dictionary content, commercial audio, exam dumps,
  private learning records, credentials, or private deployment URLs.
- Update `THIRD_PARTY_NOTICES.md` when adding a distributed dependency or asset.
- Run `npm run audit` before submitting.

There is no CLA. Contributions are accepted under the repository's MIT License.

## Dictionary providers

New providers should:

1. parse untrusted input outside the UI layer;
2. enforce explicit byte, entry, and decompression limits;
3. sanitize HTML before storage and rendering;
4. avoid automatic external network requests;
5. preserve a stable normalized headword key;
6. document the source format, limitations, and license implications.

## Reporting a security issue

Do not open a public issue for a vulnerability. Follow [SECURITY.md](./SECURITY.md).
