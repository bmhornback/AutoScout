# Contributor guidance

- Keep unknown research data explicitly unknown; never infer vehicle facts or reliability claims.
- Keep scoring, validation, persistence, import/export, and UI concerns separated.
- Preserve IndexedDB schema versions and provide migration-safe backup formats.
- User-created records, images, and backups must never be committed.
- Validate all imported and user-entered data. Escape CSV formula-leading characters.
- Keep mobile touch targets, offline behavior, privacy, and accessibility intact.
- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.

See the files in `docs/` for the product model and implementation constraints.
