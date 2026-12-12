import { describe, expect, it, vi } from 'vitest'
import { previewRows } from '../services/importExport'

describe('spreadsheet import preview', () => {
  it('maps common columns, retains explicit unknowns, and detects duplicates', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'id' })
    const rows = [['Make', 'Model', 'Engine', 'Drivetrain', 'Displacement'], ['Subaru', 'Outback', '2.5L', 'AWD', 2.5], ['Subaru', 'Outback', '2.5L', 'AWD', 2.5], ['', 'No make', '', '', '']] as const
    const preview = previewRows(['Shortlist'], 'Shortlist', rows as never)
    expect(preview.mapping.manufacturer).toBe('Make')
    expect(preview.records).toHaveLength(1)
    expect(preview.records[0].price).toBeNull()
    expect(preview.duplicateCount).toBe(1)
    expect(preview.errors).toHaveLength(1)
  })
})
