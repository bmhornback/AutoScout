# Product requirements

AutoScout supports a research-to-purchase workflow for a tall driver with a long-term, high-mileage ownership goal. Driver fit and mechanical durability are the central priorities, followed by utility, operating cost, fuel use, and optional capability.

## Core requirements

1. Keep vehicle-platform research separate from VIN-specific records.
2. Make every purchasing requirement configurable, enabled/disabled, and mandatory or preferred.
3. Preserve candidate history while promoting, eliminating, restoring, or archiving candidates.
4. Treat unanswered evaluations as unknown rather than zero.
5. Make driver-fit failure a mandatory gate unless an explicit documented override is recorded.
6. Keep scores qualitative and explain their inputs and completeness.
7. Support mobile quick fit, detailed fit, and separate repeatable test drives.
8. Store records and photographs locally; provide explicit backup and restore.
9. Work offline after installation and after the first successful load.
10. Deploy statically on GitHub Pages without a server.

## Initial assumptions

The referenced workbook and dealership guide were not present in the repository. The shortlist in `src/database/seed.ts` is therefore an illustrative implementation of the supplied problem statement, not authoritative vehicle research. Discrepancies must be resolved by importing the actual workbook and verifying its sources.

Vehicle modification planning, automatic dealership scraping, cloud synchronization, accounts, and paid backend features are intentionally outside this MVP.
