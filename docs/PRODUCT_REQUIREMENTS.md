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
   - Keep a per-VIN salesperson questionnaire for provenance, title, price, warranty, recalls, maintenance, prior use, keys, and independent inspection.
   - Compare platform-level tall-driver comfort before a specific VIN is available, including headroom, knee clearance, seat travel/support, steering reach, visibility, entry/exit, and ride comfort.
8. Store records and photographs locally; provide explicit backup and restore.
9. Work offline after installation and after the first successful load.
10. Deploy statically on GitHub Pages without a server.

## Initial assumptions

The supplied workbook is seeded into `src/database/seed.ts`. Its qualitative scores and shopping targets are preserved; the app does not represent them as measured failure rates or live listings. Physical-fit estimates remain provisional until actual dealership evaluations are recorded.

Vehicle modification planning, automatic dealership scraping, cloud synchronization, accounts, and paid backend features are intentionally outside this MVP.

Platform research scores and the shortlist ranking are recalculated with the same configured weights for every added or imported platform. The shortlist defaults to highest overall rating first; unknown research is not treated as zero.
