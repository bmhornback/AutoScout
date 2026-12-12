import readXlsxFile, { type SheetData } from 'read-excel-file/browser'
import writeXlsxFile from 'write-excel-file/browser'
import type { BackupPayload, Vehicle } from '../domain/models'
import { vehicleSchema } from '../domain/models'

const id = () => crypto.randomUUID()
export interface ImportPreview {
  sheets: string[]
  sheet: string
  columns: string[]
  mapping: Record<string, string>
  records: Vehicle[]
  errors: string[]
  duplicateCount: number
}

const aliases: Record<keyof Pick<Vehicle, 'manufacturer' | 'model' | 'years' | 'engine' | 'displacement' | 'transmission' | 'drivetrain' | 'status' | 'mpg' | 'price' | 'mileage' | 'cargo' | 'reliabilityNotes' | 'concerns'>, string[]> = {
  manufacturer: ['manufacturer', 'make', 'brand'], model: ['model'], years: ['years', 'model years', 'year range'],
  engine: ['engine', 'powertrain'], displacement: ['displacement', 'engine displacement', 'liters'],
  transmission: ['transmission'], drivetrain: ['drivetrain', 'drive'], status: ['status', 'candidate status'],
  mpg: ['mpg', 'combined mpg'], price: ['price', 'purchase price'], mileage: ['mileage', 'target mileage'],
  cargo: ['cargo', 'cargo capacity'], reliabilityNotes: ['durability', 'reliability', 'assessment'],
  concerns: ['concerns', 'reliability concerns', 'known issues'],
}

export async function previewSpreadsheet(file: File): Promise<ImportPreview> {
  const workbook = await readXlsxFile(file)
  const sheet = workbook[0]
  if (!sheet) throw new Error('The workbook does not contain any worksheets.')
  return previewRows(workbook.map((entry) => entry.sheet), sheet.sheet, sheet.data)
}

export function previewRows(sheets: string[], sheet: string, rows: SheetData): ImportPreview {
  const columns = (rows[0] ?? []).map((value) => String(value ?? '').trim())
  const mapping: Record<string, string> = {}
  for (const [field, names] of Object.entries(aliases)) {
    const match = columns.find((column) => names.includes(column.toLowerCase()))
    if (match) mapping[field] = match
  }
  const now = new Date().toISOString()
  const records: Vehicle[] = []
  const errors: string[] = []
  const seen = new Set<string>()
  let duplicateCount = 0
  for (const [index, row] of rows.slice(1).entries()) {
    const get = (field: string) => {
      const column = mapping[field]
      return column ? row[columns.indexOf(column)] : undefined
    }
    const manufacturer = String(get('manufacturer') ?? '').trim()
    const model = String(get('model') ?? '').trim()
    if (!manufacturer || !model) { errors.push(`Row ${index + 2}: manufacturer and model are required`); continue }
    const number = (field: string) => {
      const value = Number(String(get(field) ?? '').replace(/[$,]/g, ''))
      return Number.isFinite(value) && get(field) !== undefined ? value : null
    }
    const raw = {
      id: id(), manufacturer, model, years: String(get('years') ?? ''), generation: '', trims: '',
      engine: String(get('engine') ?? 'Unknown'), fuelType: 'Unknown', fuelGrade: 'Unknown', hybridStatus: 'Unknown', displacement: number('displacement'),
      transmission: String(get('transmission') ?? 'Unknown'), drivetrain: String(get('drivetrain') ?? 'Unknown'),
      mpg: number('mpg'), cargo: number('cargo'), groundClearance: null, price: number('price'), mileage: number('mileage'),
      status: ['Primary', 'Reserve', 'Optional', 'Watchlist', 'Finalist', 'Eliminated', 'Purchased', 'Archived'].includes(String(get('status'))) ? String(get('status')) : 'Optional',
      engineConfidence: 'Unknown', transmissionConfidence: 'Unknown', certainty: 'Unknown', estimatedFit: null,
      reliabilityNotes: String(get('reliabilityNotes') ?? 'Unknown'), concerns: String(get('concerns') ?? 'Unknown'),
      inspectionNotes: '', sources: `Imported from ${sheet}`, notes: '', eliminationReason: '',
      lastVerified: null, createdAt: now, updatedAt: now,
    }
    const parsed = vehicleSchema.safeParse(raw)
    if (!parsed.success) { errors.push(`Row ${index + 2}: ${parsed.error.issues.map((issue) => issue.message).join(', ')}`); continue }
    const key = `${manufacturer}|${model}|${raw.engine}`.toLowerCase()
    if (seen.has(key)) duplicateCount++
    else records.push(parsed.data)
    seen.add(key)
  }
  return { sheets, sheet, columns, mapping, records, errors, duplicateCount }
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = name; link.click()
  URL.revokeObjectURL(url)
}
export function downloadJson(payload: BackupPayload) {
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `autoscout-backup-${payload.exportedAt.slice(0, 10)}.json`)
}
export function exportCsv(rows: Record<string, unknown>[], name = 'autoscout-export.csv') {
  if (!rows.length) return
  const escape = (value: unknown) => {
    let text = value == null ? '' : String(value)
    if (/^[=+@-]/.test(text)) text = `'${text}`
    return `"${text.replaceAll('"', '""')}"`
  }
  const keys = Object.keys(rows[0])
  const content = [keys.map(escape).join(','), ...rows.map((row) => keys.map((key) => escape(row[key])).join(','))].join('\n')
  downloadBlob(new Blob([content], { type: 'text/csv' }), name)
}
export async function exportXlsx(vehicles: Vehicle[]) {
  const result = writeXlsxFile([
    ['Manufacturer', 'Model', 'Engine', 'Displacement', 'Drivetrain', 'Status', 'Reliability notes'],
    ...vehicles.map((vehicle) => [vehicle.manufacturer, vehicle.model, vehicle.engine, vehicle.displacement ?? '', vehicle.drivetrain, vehicle.status, vehicle.reliabilityNotes]),
  ])
  downloadBlob(await result.toBlob(), 'autoscout-research.xlsx')
}
export function parseBackup(text: string): BackupPayload {
  const data = JSON.parse(text) as BackupPayload
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.vehicles) || !Array.isArray(data.individualVehicles)) throw new Error('Invalid AutoScout backup.')
  data.vehicles = data.vehicles.map((vehicle) => vehicleSchema.parse(vehicle))
  return data
}
