# Deployment

## GitHub Pages

The repository includes `.github/workflows/pages.yml`.

1. In GitHub repository settings, open **Pages**.
2. Set **Source** to **GitHub Actions**.
3. Push a commit to `main`.
4. The workflow builds with:

   ```bash
   VITE_BASE_PATH="/<repository-name>/" npm run build
   ```

5. GitHub deploys `dist/` to Pages.

The expected project URL is:

```text
https://<owner>.github.io/shici-open/
```

No API, database, secret, or server process is required.

## Static hosting generally

After `npm ci && npm run build`, deploy the contents of `dist/` to any HTTPS
static host. The host must:

- serve `index.html` as the fallback for navigation;
- preserve `.webmanifest`, `.js`, `.css`, `.ttf`, `.png` MIME types;
- allow service-worker JavaScript from the same origin.

For a non-root path, set `VITE_BASE_PATH=/your-path/` before building.

## Local preview

```bash
npm run build
npm run preview
```

## PWA installation

- iPhone Safari: Share → Add to Home Screen.
- Android Chrome: Install app / Add to Home screen.
- Desktop Chrome/Edge: install icon in the address bar.

After one successful online load, the service worker should have precached the
app shell and starter data.

## No private infrastructure

This repository intentionally does not contain:

- the private Shici site URL;
- private Cloudflare/D1 identifiers;
- the private ChatGPT Sites project;
- private dictionary/audio locations;
- credentials or deployment tokens.
