import type { Confidence, FitEvaluation, FitItem, Requirement, Settings, Uncertainty, Vehicle } from './models'

export const confidenceScores: Record<Confidence, number | null> = {
  'Very high': 10, High: 9, 'Moderate-high': 7.5, Moderate: 6.5,
  'Moderate-low': 5, Low: 4, 'Very low': 2, Unknown: null,
}
export const uncertaintyToCertaintyScores: Record<Uncertainty, number | null> = {
  Low: 10, 'Low-moderate': 8.5, Moderate: 7.5, 'Moderate-high': 6, High: 4, Unknown: null,
}
export function weightedAverage(items: Array<{ score: number | null; weight: number }>) {
  const answered = items.filter((item): item is { score: number; weight: number } => item.score !== null)
  const answeredWeight = answered.reduce((sum, item) => sum + item.weight, 0)
  if (answeredWeight === 0) return { score: null, completeness: 0 }
  const score = answered.reduce((sum, item) => sum + item.score * item.weight, 0) / answeredWeight
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0)
  return { score, completeness: totalWeight ? answeredWeight / totalWeight : 0 }
}
export function durabilityScore(vehicle: Vehicle, weights: Settings['durabilityWeights']) {
  if (vehicle.reportedDurability !== null && weights.engine === 45 && weights.transmission === 40 && weights.certainty === 15) {
    return { score: vehicle.reportedDurability, completeness: 1 }
  }
  return weightedAverage([
    { score: confidenceScores[vehicle.engineConfidence], weight: weights.engine },
    { score: confidenceScores[vehicle.transmissionConfidence], weight: weights.transmission },
    { score: uncertaintyToCertaintyScores[vehicle.certainty], weight: weights.certainty },
  ])
}
const categoryGroups: Record<string, string[]> = {
  Headroom: ['Headroom'], 'Legroom and knee clearance': ['Legroom', 'Right knee clearance', 'Left knee clearance'],
  'Seat comfort and support': ['Seat cushion and thigh support', 'Lumbar support', 'Head restraint height'],
  'Steering wheel positioning': ['Steering wheel adjustment and reach', 'Pedal positioning', 'Dead-pedal comfort'],
  'Shoulder and hip room': ['Shoulder room', 'Hip room'],
  Visibility: ['Instrument cluster visibility', 'Windshield visibility', 'Traffic light visibility'],
  'Entry and exit': ['Entry and exit'], 'Ride comfort': ['Overall seating position'],
}
export function fitScore(evaluation: Pick<FitEvaluation, 'items'> | null, weights: Settings['driverFitWeights']) {
  if (!evaluation) return { score: null, completeness: 0 }
  const items = Object.entries(weights).map(([group, weight]) => {
    const values = categoryGroups[group]?.map((name) => evaluation.items[name]?.score)
      .filter((score): score is number => typeof score === 'number') ?? []
    return { score: values.length ? values.reduce((sum, score) => sum + score, 0) / values.length * 10 : null, weight }
  })
  return weightedAverage(items)
}
export function platformFitScore(vehicle: Pick<Vehicle, 'estimatedFit' | 'platformComfort'>, weights: Settings['driverFitWeights']) {
  const researched = weightedAverage(Object.entries(weights).map(([category, weight]) => {
    const score = vehicle.platformComfort?.[category as keyof Vehicle['platformComfort']]?.score
    return { score: score == null ? null : score * 10, weight }
  }))
  if (researched.score !== null) return { ...researched, source: 'research' as const }
  return {
    score: vehicle.estimatedFit === null ? null : vehicle.estimatedFit * 10,
    completeness: vehicle.estimatedFit === null ? 0 : 1,
    source: 'estimate' as const,
  }
}
export function fitFailed(evaluation: FitEvaluation | null) {
  if (!evaluation || evaluation.overrideFitGate) return false
  return Object.values(evaluation.items).some((item: FitItem) => item.result === 'Fail')
}
export function validateWeights(weights: Record<string, number>) {
  const values = Object.values(weights)
  return values.length > 0 && values.every((value) => value >= 0) && Math.abs(values.reduce((sum, value) => sum + value, 0) - 100) < 0.001
}
export function purchasingScore(fit: number | null, durability: number | null, weights: Settings['decisionWeights']) {
  return weightedAverage([{ score: fit, weight: weights.fit }, { score: durability === null ? null : durability * 10, weight: weights.durability }])
}
export type RequirementResult = { outcome: 'Meets requirement' | 'Does not meet requirement' | 'Unknown' | 'Approved exception' | 'Not applicable'; reason: string; requirement: Requirement }
export function evaluateRequirements(vehicle: Vehicle, requirements: Requirement[]): RequirementResult[] {
  return requirements.filter((requirement) => requirement.enabled).map((requirement) => {
    const source = requirement.field === 'price' ? vehicle.price : requirement.field === 'mileage' ? vehicle.mileage
      : requirement.field === 'displacement' ? vehicle.displacement : requirement.field === 'drivetrain' ? vehicle.drivetrain
      : requirement.field === 'engine' ? vehicle.engine : `${vehicle.fuelType} ${vehicle.fuelGrade}`
    if (source === null || source === '') return { outcome: 'Unknown', reason: `${requirement.label} is not known`, requirement }
    const expected = requirement.value
    const passes = requirement.operator === '<=' ? Number(source) <= Number(expected)
      : requirement.operator === '>=' ? Number(source) >= Number(expected)
      : requirement.operator === 'includes' ? String(source).toLowerCase().includes(String(expected).toLowerCase())
      : !String(source).toLowerCase().includes(String(expected).toLowerCase())
    return { outcome: passes ? 'Meets requirement' : 'Does not meet requirement', reason: `${String(source)} ${passes ? 'meets' : 'does not meet'} ${requirement.label}`, requirement }
  })
}
export function mandatoryFailure(vehicle: Vehicle, requirements: Requirement[]) {
  return evaluateRequirements(vehicle, requirements).some(({ outcome, requirement }) => requirement.mandatory && (outcome === 'Does not meet requirement' || outcome === 'Unknown'))
}
export function ownershipCost(input: { annualMiles: number; mpg: number; fuelPrice: number; years: number; price: number; downPayment: number; interestRate: number; loanYears: number }) {
  const annualFuel = input.annualMiles / input.mpg * input.fuelPrice
  const principal = Math.max(0, input.price - input.downPayment)
  const monthlyRate = input.interestRate / 1200
  const payments = input.loanYears * 12
  const monthlyLoan = monthlyRate ? principal * monthlyRate / (1 - (1 + monthlyRate) ** -payments) : principal / payments
  const loanInterest = Math.max(0, monthlyLoan * payments - principal)
  return { annualFuel, monthlyFuel: annualFuel / 12, durationFuel: annualFuel * input.years,
    fuelPer100k: 100000 / input.mpg * input.fuelPrice, endingMiles: input.annualMiles * input.years,
    monthlyLoan, loanInterest, cashOutlay: input.price + annualFuel * input.years + loanInterest }
}
export function normalizeScore(score: number, sourceMin = 1, sourceMax = 10) {
  return Math.max(0, Math.min(100, (score - sourceMin) / (sourceMax - sourceMin) * 100))
}
