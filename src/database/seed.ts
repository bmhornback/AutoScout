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
interface ResearchDetails {
  years: string; targetTrim: string; mpg: number | null; legroom: number | null; headroom: number | null
  cargo: number | null; clearance: number | null; targetLow: number | null; targetHigh: number | null
  estimatedFit: number | null; engineConfidence: Vehicle['engineConfidence']; transmissionConfidence: Vehicle['transmissionConfidence']
  certainty: Vehicle['certainty']; reportedDurability: number; strengths: string; concerns: string; inspection: string
}
const researchDetails: Record<string, ResearchDetails> = {
  'Subaru|Outback': { years: '2023-2025', targetTrim: 'Premium 2.5L', mpg: 28, legroom: 42.8, headroom: 40.1, cargo: 75.6, clearance: 8.7, targetLow: 22000, targetHigh: 28000, estimatedFit: 9.5, engineConfidence: 'High', transmissionConfidence: 'Moderate', certainty: 'Moderate', reportedDurability: 7.78, strengths: 'Mature non-turbo engine; spacious touring platform.', concerns: 'CVT repair exposure; wheel bearings; thermal control valve on applicable years.', inspection: 'Check CVT service, leaks, cooling system and recall history.' },
  'Subaru|Forester': { years: '2022-2024', targetTrim: 'Base / Premium', mpg: 29, legroom: 43.3, headroom: 41.2, cargo: 74.2, clearance: 8.7, targetLow: 21000, targetHigh: 27000, estimatedFit: 10, engineConfidence: 'High', transmissionConfidence: 'Moderate', certainty: 'Moderate', reportedDurability: 7.78, strengths: 'Established AWD and non-turbo engine; upright seating.', concerns: 'CVT, wheel bearings, thermal control valve; moonroof reduces headroom.', inspection: 'Try Base and Premium seats; check CVT and cooling history.' },
  'Toyota|RAV4': { years: '2021-2025', targetTrim: 'XLE / Adventure', mpg: 29, legroom: 41, headroom: 39.5, cargo: 69.8, clearance: 8.4, targetLow: 23000, targetHigh: 29000, estimatedFit: 8, engineConfidence: 'High', transmissionConfidence: 'High', certainty: 'Low-moderate', reportedDurability: 8.93, strengths: 'Established non-turbo engine and conventional automatic; strong parts support.', concerns: 'Coolant bypass valve, water intrusion, transmission and AWD behavior.', inspection: 'Inspect coolant leaks, roof/headliner, shifting and AWD noise.' },
  'Mazda|CX-50': { years: '2024-2025', targetTrim: '2.5 S Preferred', mpg: 28, legroom: 41.7, headroom: 39.1, cargo: 56.3, clearance: 8.3, targetLow: 23000, targetHigh: 28000, estimatedFit: 8.5, engineConfidence: 'High', transmissionConfidence: 'High', certainty: 'Moderate', reportedDurability: 8.78, strengths: 'Established engine and conventional six-speed automatic.', concerns: 'Newer platform; differential noise, leaks; smaller cargo area than Escape.', inspection: 'Check cold shifts, differential, oil leaks and knee clearance.' },
  'Honda|Passport': { years: '2022-2025', targetTrim: 'EX-L / TrailSport AWD', mpg: 21, legroom: 40.9, headroom: 39.5, cargo: 77.7, clearance: 8.1, targetLow: 24000, targetHigh: 29000, estimatedFit: 9, engineConfidence: 'High', transmissionConfidence: 'Moderate-high', certainty: 'Moderate', reportedDurability: 8.18, strengths: 'Established naturally aspirated V6; wide two-row cabin; torque-vectoring AWD.', concerns: 'Timing belt/water pump service; cylinder deactivation; nine-speed shift quality; higher fuel use.', inspection: 'Check timing belt schedule, recall history, transmission shifts and rear differential service.' },
  'Mazda|CX-5': { years: '2022-2025', targetTrim: '2.5 S Select / Preferred', mpg: 26, legroom: 41, headroom: 39.7, cargo: 59.3, clearance: null, targetLow: 20000, targetHigh: 27000, estimatedFit: 8, engineConfidence: 'High', transmissionConfidence: 'High', certainty: 'Low-moderate', reportedDurability: 8.93, strengths: 'Mature platform; established engine and automatic.', concerns: 'Cylinder head/oil leaks; cylinder deactivation varies; less cargo than Escape.', inspection: 'Inspect leaks, engine configuration and AWD operation.' },
  'Subaru|Outback Wilderness': { years: '2022-2025', targetTrim: 'Wilderness AWD', mpg: 24, legroom: 42.8, headroom: 40.1, cargo: 75.7, clearance: 9.5, targetLow: 22000, targetHigh: 26000, estimatedFit: 9.5, engineConfidence: 'Moderate-high', transmissionConfidence: 'Moderate', certainty: 'Moderate-high', reportedDurability: 6.88, strengths: 'Established FA24 turbo; high-torque CVT; practical factory capability.', concerns: 'Turbo and CVT repair exposure; oil leaks; first-year trim (2022); higher fuel use.', inspection: 'Cold/hot CVT test; oil pan and turbo inspection; cooling system; underbody; recall history.' },
  'Kia|Sportage': { years: '2024-2025', targetTrim: 'EX / X-Line AWD', mpg: 25, legroom: 41.4, headroom: 39.6, cargo: 74.1, clearance: 8.3, targetLow: 21000, targetHigh: 27000, estimatedFit: 8.5, engineConfidence: 'Moderate', transmissionConfidence: 'Moderate-high', certainty: 'Moderate-high', reportedDurability: 6.83, strengths: 'Non-turbo 2.5L; conventional automatic; generous storage.', concerns: 'Less established extreme-mileage engine record; injector leaks and oil consumption concerns; VIN-specific campaigns.', inspection: 'Check injector campaign, oil level/history, misfire codes, transmission pump recall and CPO coverage.' },
  'Hyundai|Tucson': { years: '2023-2025', targetTrim: 'SEL / XRT AWD', mpg: 25, legroom: 41.4, headroom: 40.1, cargo: 80.3, clearance: 8.3, targetLow: 20000, targetHigh: 26000, estimatedFit: 8.5, engineConfidence: 'Moderate', transmissionConfidence: 'Moderate-high', certainty: 'Moderate-high', reportedDurability: 6.83, strengths: 'Non-turbo 2.5L; conventional automatic; generous storage.', concerns: 'Less established extreme-mileage engine record; injector leaks; oil consumption reports; VIN-specific rod bolt and pump recalls.', inspection: 'Check injector campaign, oil consumption history, VIN recalls, cold start, transmission and CPO coverage.' },
  'Toyota|4Runner': { years: '2018-2022', targetTrim: 'SR5 4WD', mpg: 17, legroom: null, headroom: null, cargo: null, clearance: null, targetLow: null, targetHigh: null, estimatedFit: 10, engineConfidence: 'Very high', transmissionConfidence: 'Very high', certainty: 'Low', reportedDurability: 10, strengths: 'Established body-on-frame platform and V6; strong parts and aftermarket support.', concerns: 'Fuel consumption; qualifying examples may exceed budget or mileage/age preferences.', inspection: 'Only revisit if a clean example meets price, mileage, age and fit requirements; check frame corrosion and 4WD operation.' },
}
export const seedVehicles: Vehicle[] = candidates.map((candidate, index) => {
  const details = researchDetails[`${candidate.manufacturer}|${candidate.model}`]
  return {
  ...candidate, id: `seed-${index + 1}`, generation: '', years: details.years, trims: '', targetTrim: details.targetTrim,
  fuelType: 'Conventional gasoline', fuelGrade: 'Regular 87 octane', hybridStatus: 'Non-hybrid', mpg: details.mpg, legroom: details.legroom, headroom: details.headroom,
  cargo: details.cargo, groundClearance: details.clearance, price: null, targetLow: details.targetLow, targetHigh: details.targetHigh, mileage: null,
  engineConfidence: details.engineConfidence,
  transmissionConfidence: details.transmissionConfidence,
  certainty: details.certainty,
  reportedDurability: details.reportedDurability,
  estimatedFit: details.estimatedFit,
  platformComfort: {},
  reliabilityNotes: details.strengths,
  concerns: details.concerns,
  inspectionNotes: details.inspection,
  sources: 'SUV_Dealership_Shortlist_Powertrain_Scoring.xlsx',
  notes: 'Seeded directly from the supplied workbook. Ratings are qualitative research estimates, not failure probabilities.',
  eliminationReason: '', lastVerified: null, createdAt: now, updatedAt: now,
  }
})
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
