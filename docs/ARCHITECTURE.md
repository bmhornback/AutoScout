# Architecture

AutoScout is a React/TypeScript Vite PWA with hash-compatible in-app navigation and a repository base path of `/AutoScout/`.

## Layers

- `src/domain`: Zod entity schemas and pure scoring/validation functions.
- `src/database`: versioned Dexie database, indexes, seeded defaults, backup, and restore.
- `src/services`: spreadsheet import/export, CSV formula protection, and photo compression.
- `src/App.tsx`: mobile-first feature workflows using live IndexedDB queries.
- `public/sw.js`: static application-shell cache with network-first asset updates.
- `src/tests` / `e2e`: focused domain, import, persistence, and user-flow checks.

## Persistence

Dexie owns eight IndexedDB object stores. React observes them with `useLiveQuery`, so local writes update the UI without a server. Database names and IDs are stable across releases. New schema versions must migrate rather than delete the database.

## Offline model

The service worker caches the shell and requested same-origin assets. Core CRUD, scoring, forms, backups, and photographs are local. External recall, listing, mapping, and optional decoder links are user-initiated network operations.

## Extensibility

Storage is centralized behind `src/database/db.ts`; scoring is centralized in `src/domain/scoring.ts`; schemas and backup versions are defined in `src/domain/models.ts`. Future remote providers can implement repository interfaces without moving scoring or privacy policy into UI components.
