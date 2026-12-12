import { z } from 'zod'

export const candidateStatuses = ['Primary', 'Reserve', 'Optional', 'Watchlist', 'Finalist', 'Eliminated', 'Purchased', 'Archived'] as const
export type CandidateStatus = (typeof candidateStatuses)[number]
export type FitResult = 'Pass' | 'Marginal' | 'Fail' | 'Not evaluated'
export type Confidence = 'Very high' | 'High' | 'Moderate-high' | 'Moderate' | 'Moderate-low' | 'Low' | 'Very low' | 'Unknown'
export type Uncertainty = 'Low' | 'Low-moderate' | 'Moderate' | 'Moderate-high' | 'High' | 'Unknown'
export const platformComfortCategories = [
  'Headroom', 'Legroom and knee clearance', 'Seat comfort and support', 'Steering wheel positioning',
  'Shoulder and hip room', 'Visibility', 'Entry and exit', 'Ride comfort',
] as const
export type PlatformComfortCategory = (typeof platformComfortCategories)[number]
export const salespersonQuestions = [
  { id: 'original-powertrain', question: 'Is this the original engine and transmission?', importance: 'Critical' },
  { id: 'clean-title', question: 'Is the title clean?', importance: 'Critical' },
  { id: 'vehicle-history', question: 'Can I obtain the CARFAX or AutoCheck report?', importance: 'Critical' },
  { id: 'maintenance-records', question: 'Are maintenance records available?', importance: 'Critical' },
  { id: 'out-the-door', question: 'What is the actual out-the-door price?', importance: 'Critical' },
  { id: 'dealer-addons', question: 'Are there mandatory dealership add-ons?', importance: 'High' },
  { id: 'cpo', question: 'Is it manufacturer-certified pre-owned?', importance: 'High' },
  { id: 'factory-warranty', question: 'What factory warranty remains?', importance: 'High' },
  { id: 'major-repairs', question: 'Has the vehicle undergone any major repairs?', importance: 'High' },
  { id: 'prior-use', question: 'Was it a rental, fleet, or personal vehicle?', importance: 'High' },
  { id: 'recalls', question: 'Are all applicable recalls completed?', importance: 'High' },
  { id: 'inventory-time', question: 'How long has it been in inventory?', importance: 'Useful' },
  { id: 'keys', question: 'Are both original keys included?', importance: 'Useful' },
  { id: 'independent-inspection', question: 'Can I arrange an independent inspection?', importance: 'Critical before purchase' },
] as const
export type SalespersonQuestionId = (typeof salespersonQuestions)[number]['id']
const salespersonResponseSchema = z.object({
  answer: z.enum(['Not asked', 'Yes', 'No', 'Unknown']).default('Not asked'),
  notes: z.string().default(''),
})
const platformComfortItemSchema = z.object({
  score: z.number().min(1).max(10).nullable().default(null),
  notes: z.string().default(''),
})

export const vehicleSchema = z.object({
  id: z.string(), manufacturer: z.string().min(1), model: z.string().min(1),
  generation: z.string().default(''), years: z.string().default(''), trims: z.string().default(''), targetTrim: z.string().default(''),
  engine: z.string().default('Unknown'), fuelType: z.string().default('Conventional gasoline'),
  fuelGrade: z.string().default('Regular 87 octane'), hybridStatus: z.enum(['Non-hybrid', 'Hybrid', 'Plug-in hybrid', 'Mild hybrid', 'Unknown']).default('Unknown'),
  displacement: z.number().nonnegative().nullable(),
  transmission: z.string().default('Unknown'), drivetrain: z.string().default('Unknown'),
  mpg: z.number().nonnegative().nullable(), legroom: z.number().nonnegative().nullable(), headroom: z.number().nonnegative().nullable(),
  cargo: z.number().nonnegative().nullable(),
  groundClearance: z.number().nonnegative().nullable(), price: z.number().nonnegative().nullable(),
  targetLow: z.number().nonnegative().nullable().default(null), targetHigh: z.number().nonnegative().nullable().default(null),
  mileage: z.number().nonnegative().nullable(), status: z.enum(candidateStatuses),
  engineConfidence: z.enum(['Very high', 'High', 'Moderate-high', 'Moderate', 'Moderate-low', 'Low', 'Very low', 'Unknown']),
  transmissionConfidence: z.enum(['Very high', 'High', 'Moderate-high', 'Moderate', 'Moderate-low', 'Low', 'Very low', 'Unknown']),
  certainty: z.enum(['Low', 'Low-moderate', 'Moderate', 'Moderate-high', 'High', 'Unknown']),
  reportedDurability: z.number().min(0).max(10).nullable().default(null),
  estimatedFit: z.number().min(1).max(10).nullable(),
  platformComfort: z.partialRecord(z.enum(platformComfortCategories), platformComfortItemSchema).default({}),
  reliabilityNotes: z.string().default('Unknown'), concerns: z.string().default('Unknown'),
  inspectionNotes: z.string().default(''), sources: z.string().default(''), notes: z.string().default(''),
  eliminationReason: z.string().default(''), lastVerified: z.string().nullable(),
  createdAt: z.string(), updatedAt: z.string(),
})
export type Vehicle = z.infer<typeof vehicleSchema>

export const vinSchema = z.string().toUpperCase().regex(/^[A-HJ-NPR-Z0-9]{17}$/, 'VIN must contain 17 valid characters')

export const individualVehicleSchema = z.object({
  id: z.string(), platformId: z.string(), vin: z.string().default(''),
  year: z.number().int().min(1885).max(2100), trim: z.string().default(''),
  mileage: z.number().nonnegative().nullable(), advertisedPrice: z.number().nonnegative().nullable(),
  negotiatedPrice: z.number().nonnegative().nullable(), outTheDoorPrice: z.number().nonnegative().nullable(),
  dealershipId: z.string().default(''), listingUrl: z.string().default(''), stockNumber: z.string().default(''),
  exteriorColor: z.string().default(''), interiorColor: z.string().default(''),
  availability: z.enum(['Available', 'Pending', 'Sold', 'Unknown']).default('Unknown'),
  historyStatus: z.enum(['Not checked', 'Clean', 'Concern', 'Unknown']).default('Not checked'),
  accidentHistory: z.string().default('Unknown'), titleStatus: z.string().default('Unknown'),
  owners: z.number().int().nonnegative().nullable(), maintenanceHistory: z.string().default(''),
  inspectionStatus: z.string().default('Not inspected'), notes: z.string().default(''),
  salespersonResponses: z.record(z.string(), salespersonResponseSchema).default({}),
  evaluationStatus: z.enum(['New', 'Fit complete', 'Test driven', 'Qualified', 'Eliminated']).default('New'),
  purchaseStatus: z.enum(['Researching', 'Negotiating', 'Purchased', 'Passed']).default('Researching'),
  createdAt: z.string(), updatedAt: z.string(),
})
export type IndividualVehicle = z.infer<typeof individualVehicleSchema>

export const fitCategories = [
  'Headroom', 'Legroom', 'Seat travel', 'Right knee clearance', 'Left knee clearance',
  'Shoulder room', 'Hip room', 'Seat cushion and thigh support', 'Lumbar support',
  'Head restraint height', 'Steering wheel adjustment and reach', 'Pedal positioning',
  'Dead-pedal comfort', 'Instrument cluster visibility', 'Windshield visibility',
  'Traffic light visibility', 'Armrest positioning', 'Entry and exit',
  'Overall seating position', "Cargo space with driver's seat adjusted",
] as const
export type FitCategory = (typeof fitCategories)[number]
export interface FitItem { result: FitResult; score: number | null; note: string }
export interface FitEvaluation {
  id: string; individualVehicleId: string; mode: 'Quick' | 'Comprehensive'; date: string
  items: Record<string, FitItem>; complete: boolean; overrideFitGate: boolean; notes: string
}
export interface TestDrive {
  id: string; individualVehicleId: string; date: string; durationMinutes: number | null
  distanceMiles: number | null; roadConditions: string; rideQuality: FitResult; engineResponse: FitResult
  transmission: FitResult; braking: FitResult; steering: FitResult; visibility: FitResult
  longDistanceComfort: FitResult; noises: string; warningLights: string; observations: string; overall: FitResult
}
export interface Dealership {
  id: string; name: string; address: string; website: string; phone: string; contactName: string
  contactPhone: string; contactEmail: string; notes: string
}
export interface DealershipVisit {
  id: string; dealershipId: string; date: string; notes: string; vehicleIds: string[]
}
export interface Photo {
  id: string; individualVehicleId: string; category: string; name: string; blob: Blob; createdAt: string
}
export interface Requirement {
  id: string; label: string; field: 'price' | 'mileage' | 'displacement' | 'drivetrain' | 'engine' | 'fuel'
  operator: '<=' | '>=' | 'includes' | 'excludes'; value: string | number
  enabled: boolean; mandatory: boolean
}
export interface Settings {
  id: 'settings'; driverFitWeights: Record<string, number>
  durabilityWeights: { engine: number; transmission: number; certainty: number }
  decisionWeights: { fit: number; durability: number }; requirements: Requirement[]
  fuelPrice: number; annualMiles: number; ownershipYears: number; interestRate: number
  theme: 'system' | 'light' | 'dark'; schemaVersion: number
}
export interface PhotoBackup {
  id: string
  individualVehicleId: string
  category: string
  name: string
  mimeType: string
  dataUrl: string
  createdAt: string
}
export interface BackupPayload {
  schemaVersion: number; exportedAt: string; vehicles: Vehicle[]; individualVehicles: IndividualVehicle[]
  evaluations: FitEvaluation[]; testDrives: TestDrive[]; dealerships: Dealership[]
  visits: DealershipVisit[]; settings: Settings[]; photos?: PhotoBackup[]
}
