# Deployment

## GitHub Pages

1. Open repository **Settings → Pages**.
2. Choose **GitHub Actions** as the source.
3. Push a valid commit to `main`, or manually run `Deploy AutoScout to Pages`.
4. The workflow installs with `npm ci`, type-checks, lints, tests, builds, uploads `dist`, and deploys.

Vite's `base` is `/AutoScout/`. If the repository is renamed, update `vite.config.ts`, `index.html`, and the manifest/service-worker deployment paths together.

## Updates and offline storage

The service worker uses network-first caching and deletes old AutoScout caches on activation. IndexedDB is separate from the web cache and is not deleted during updates. A schema upgrade must use a new Dexie version and explicit migration.

The current database schema is version 2. It adds no indexed fields; its migration only initializes empty platform-comfort and salesperson-questionnaire objects on records created by version 1.

## Installation

- **Android/Chrome**: open the published site, use the browser menu, and choose **Install app** or **Add to Home screen**.
- **iOS/Safari**: open the site, tap **Share**, then **Add to Home Screen**.

Use the app once while online so the shell can be cached, then test core workflows in airplane mode.
