# Import and export

## XLSX research import

1. Open **Settings & data**.
2. Select the research workbook.
3. Review detected worksheets, columns, proposed mappings, valid/invalid records, and duplicates.
4. Confirm to add records. Existing records are not automatically overwritten and duplicate platform/powertrain combinations in the import are skipped.

Recognized headings include manufacturer/make/brand, model, year range, engine, displacement, transmission, drivetrain, candidate status, MPG, price, mileage, cargo, reliability/durability, and concerns. Required model and manufacturer values remain unknown rather than invented when absent.

Imported spreadsheets are parsed as local binary files. User text is never interpreted as executable code.

## Exports

- Versioned complete JSON backup
- Research CSV and XLSX
- Evaluations, VIN records, and visit history are included in complete JSON

CSV cells beginning with `=`, `+`, `@`, or `-` are prefixed with an apostrophe to prevent spreadsheet formula execution.

## Restore

Select a JSON backup and choose replace or merge. Unsupported schema versions are rejected. Restore validates platform schemas; retain the original backup until the restored records have been reviewed.

Complete JSON backups include compressed photo blobs encoded as data URLs, along with photo category and vehicle association metadata. Restore validates the backup schema and converts photo data back to IndexedDB blobs.
