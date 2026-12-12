# Data model

## Entities

- **Vehicle**: research for a platform and distinct powertrain configuration, including optional tall-driver comfort scores and evidence by fit category.
- **IndividualVehicle**: one VIN-specific example associated with a platform by stable internal ID, including per-listing salesperson answers and evidence notes.
- **FitEvaluation**: quick or comprehensive categorical assessment and optional 1–10 scores.
- **TestDrive**: repeatable observations for an individual vehicle.
- **Dealership** and **DealershipVisit**: local contact records and visit history.
- **Photo**: compressed image blob plus category and association.
- **Settings**: scoring weights, requirements, planning assumptions, and schema version.

VIN is not the sole primary key because users can record a vehicle before a VIN is available. When supplied, VINs use 17-character ISO-3779 syntax with prohibited letters excluded. Duplicate VINs are rejected so the user can edit or merge the existing record.

## Relationships

```text
Vehicle 1 ── * IndividualVehicle 1 ── * FitEvaluation
              └── * TestDrive
              └── * Photo
              └── 0..1 Dealership 1 ── * DealershipVisit
```

## Missing values

Numeric facts are nullable, text research defaults may be `Unknown`, and unanswered fit scores are `null`. Platform comfort categories are migration-safe optional records; older version 1 records parse with an empty comfort assessment. Neither missing fit nor missing durability is substituted with zero. Unknown mandatory requirements fail qualification until evidence is provided.

## Backup

Version 1 JSON includes application records and photographs. Photographs are encoded as data URLs in the export and restored as compressed IndexedDB blobs. Backups can be large and should be stored outside the public repository.

IndexedDB schema version 2 preserves all existing records and only fills empty defaults for platform comfort and salesperson responses. Existing version 1 JSON backups remain importable because the same nested values default safely during validation.
