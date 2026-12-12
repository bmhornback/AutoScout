# AutoScout

AutoScout is an offline-first, mobile PWA for vehicle platform research, VIN-specific vehicle tracking, dealership visits, physical-fit and test-drive evaluations, comparison, ownership-cost planning, and purchasing decisions.

All user-created VINs, contacts, notes, photographs, and backups remain in the browser's IndexedDB. The GitHub Pages host serves code and non-sensitive assets only.

## MVP capabilities

- Dashboard and configurable candidate shortlist
- Platform and VIN-specific records
- Quick and comprehensive physical fit with completeness-aware scoring
- Test-drive and photo workflows
- Durability and weighted purchasing scores with transparent provisional states
- Purchasing requirement gates and comparisons
- Dealerships, visits, ownership-cost planning
- XLSX research import with preview, CSV/XLSX research export, and versioned JSON backup/restore
- Offline application shell, local persistence, and mobile installation

The supplied `SUV_Dealership_Shortlist_Powertrain_Scoring.xlsx` workbook is used as the authoritative shortlist seed. The target values are qualitative research estimates and remain explicitly provisional; unknown values are not invented.

## Development

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

## Deployment

Push to `main` or run `.github/workflows/deploy-pages.yml`. In **Settings → Pages**, select **GitHub Actions** as the source. Vite uses `/AutoScout/` so assets and hash navigation work on the repository subpath.

## Privacy

Local browser storage is not encrypted by AutoScout and can be deleted by the browser or user. Export backups regularly, protect backup files, and do not commit user-generated data. See [docs/PRIVACY.md](docs/PRIVACY.md).

## Documentation

- [Product requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATA_MODEL.md)
- [Scoring methodology](docs/SCORING_METHODOLOGY.md)
- [Import and export](docs/IMPORT_EXPORT.md)
- [Deployment](docs/DEPLOYMENT.md)
- [User guide](docs/USER_GUIDE.md)
- [Roadmap](docs/ROADMAP.md)
