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
  it('imports the supplied shortlist header and preserves workbook values', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'workbook-id' })
    const rows = [
      ['SUV SHORTLIST'],
      ['Visit rank', 'Priority', 'Vehicle', 'Years', 'Target trim (AWD)', 'Engine / transmission', 'Combined MPG', 'Legroom (in)', 'Headroom (in)', 'Max cargo (ft³)', 'Clearance (in)', 'Target low ($)', 'Target high ($)', 'Est. fit /10', 'Durability /10', 'Durability strengths', 'Reliability concerns', 'Inspection focus', 'Engine confidence', 'Transmission confidence', 'Long-term uncertainty'],
      [1, 'Primary', 'Subaru Outback', '2023-25', 'Premium 2.5L', '2.5L H4 / CVT', 28, 42.8, 40.1, 75.6, 8.7, 22000, 28000, 9.5, 7.78, 'Mature non-turbo engine', 'CVT repair exposure', 'Check CVT service', 'High', 'Moderate', 'Moderate'],
    ] as const
    const preview = previewRows(['Shortlist'], 'Shortlist', rows as never)
    expect(preview.records).toHaveLength(1)
    expect(preview.records[0]).toMatchObject({
      manufacturer: 'Subaru', model: 'Outback', targetTrim: 'Premium 2.5L', mpg: 28,
      legroom: 42.8, headroom: 40.1, cargo: 75.6, targetLow: 22000, targetHigh: 28000,
      estimatedFit: 9.5, reportedDurability: 7.78, engineConfidence: 'High',
      transmissionConfidence: 'Moderate', certainty: 'Moderate',
    })
  })
})
