import type { Settings, Vehicle } from '../domain/models'

const now = '2026-01-01T00:00:00.000Z'
const candidates: Array<Pick<Vehicle, 'manufacturer' | 'model' | 'status' | 'engine' | 'displacement' | 'transmission' | 'drivetrain'>> = [
  { manufacturer: 'Subaru', model: 'Outback', status: 'Primary', engine: '2.5L naturally aspirated', displacement: 2.5, transmission: 'Automatic CVT', drivetrain: 'AWD' },
  { manufacturer: 'Subaru', model: 'Forester', status: 'Primary', engine: '2.5L naturally aspirated', displacement: 2.5, transmission: 'Automatic CVT', drivetrain: 'AWD' },
  { manufacturer: 'Toyota', model: 'RAV4', status: 'Primary', engine: '2.5L naturally aspirated', displacement: 2.5, transmission: 'Automatic', drivetrain: 'AWD' },
  { manufacturer: 'Mazda', model: 'CX-50', status: 'Primary', engine: '2.5L naturally aspirated', displacement: 2.5, transmission: 'Automatic', drivetrain: 'AWD' },
  { manufacturer: 'Honda', model: 'Passport', status: 'Primary', engine: '3.5L V6', displacement: 3.5, transmission: 'Automatic', drivetrain: 'AWD' },
  { manufacturer: 'Mazda', model: 'CX-5', status: 'Reserve', engine: '2.5L naturally aspirated', displacement: 2.5, transmission: 'Automatic', drivetrain: 'AWD' },
  { manufacturer: 'Subaru', model: 'Outback Wilderness', status: 'Reserve', engine: '2.4L turbo', displacement: 2.4, transmission: 'Automatic CVT', drivetrain: 'AWD' },
  { manufacturer: 'Kia', model: 'Sportage', status: 'Optional', engine: '2.5L naturally aspirated', displacement: 2.5, transmission: 'Automatic', drivetrain: 'AWD' },
  { manufacturer: 'Hyundai', model: 'Tucson', status: 'Optional', engine: '2.5L naturally aspirated', displacement: 2.5, transmission: 'Automatic', drivetrain: 'AWD' },
  { manufacturer: 'Toyota', model: '4Runner', status: 'Watchlist', engine: '4.0L V6', displacement: 4, transmission: 'Automatic', drivetrain: '4WD' },
]
export const seedVehicles: Vehicle[] = candidates.map((candidate, index) => ({
  ...candidate, id: `seed-${index + 1}`, generation: '', years: '', trims: '', fuelType: 'Conventional gasoline',
  fuelGrade: 'Regular 87 octane', hybridStatus: 'Non-hybrid', mpg: null, cargo: null,
  groundClearance: null, price: null, mileage: null, engineConfidence: 'Unknown',
  transmissionConfidence: 'Unknown', certainty: 'Unknown', estimatedFit: null,
  reliabilityNotes: 'Unknown — authoritative workbook was not supplied.', concerns: 'Unknown',
  inspectionNotes: '', sources: '', notes: 'Initial illustrative candidate; verify all specifications and research.',
  eliminationReason: '', lastVerified: null, createdAt: now, updatedAt: now,
}))
export const seedSettings: Settings = {
  id: 'settings',
  driverFitWeights: { Headroom: 15, 'Legroom and knee clearance': 20, 'Seat comfort and support': 20, 'Steering wheel positioning': 15, 'Shoulder and hip room': 10, Visibility: 5, 'Entry and exit': 5, 'Ride comfort': 10 },
  durabilityWeights: { engine: 45, transmission: 40, certainty: 15 },
  decisionWeights: { fit: 55, durability: 45 },
  requirements: [
    { id: 'price', label: 'Maximum purchase price ($30,000)', field: 'price', operator: '<=', value: 30000, enabled: true, mandatory: true },
    { id: 'mileage', label: 'Starting mileage below 70,000', field: 'mileage', operator: '<=', value: 70000, enabled: true, mandatory: true },
    { id: 'displacement', label: 'Engine displacement at least 2.0L', field: 'displacement', operator: '>=', value: 2, enabled: true, mandatory: true },
    { id: 'drivetrain', label: 'AWD or 4WD', field: 'drivetrain', operator: 'includes', value: 'WD', enabled: true, mandatory: true },
    { id: 'hybrid', label: 'Hybrid excluded', field: 'engine', operator: 'excludes', value: 'hybrid', enabled: true, mandatory: true },
    { id: 'fuel', label: 'Conventional gasoline', field: 'fuel', operator: 'includes', value: 'gasoline', enabled: true, mandatory: true },
    { id: 'grade', label: 'Regular unleaded 87 octane', field: 'fuel', operator: 'includes', value: 'regular', enabled: true, mandatory: true },
  ],
  fuelPrice: 4.5, annualMiles: 30000, ownershipYears: 10, interestRate: 7, theme: 'system', schemaVersion: 1,
}
