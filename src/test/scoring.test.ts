import { describe, expect, it } from 'vitest'
import { seedSettings, seedVehicles } from '../database/seed'
import { durabilityScore, fitScore, mandatoryFailure, ownershipCost, platformFitScore, purchasingScore, validateWeights, weightedAverage } from '../domain/scoring'
import { individualVehicleSchema, vehicleSchema, vinSchema, type FitEvaluation } from '../domain/models'

describe('AutoScout scoring', () => {
  it('excludes unanswered values from weighted averages and reports completeness', () => {
    expect(weightedAverage([{ score: 80, weight: 60 }, { score: null, weight: 40 }])).toEqual({ score: 80, completeness: .6 })
  })
  it('does not score unknown durability as passing', () => {
    const unknown = { ...seedVehicles[0], reportedDurability: null, engineConfidence: 'Unknown' as const, transmissionConfidence: 'Unknown' as const, certainty: 'Unknown' as const }
    expect(durabilityScore(unknown, seedSettings.durabilityWeights)).toEqual({ score: null, completeness: 0 })
  })
  it('calculates configured durability and overall weights', () => {
    const vehicle = { ...seedVehicles[0], reportedDurability: null, engineConfidence: 'High' as const, transmissionConfidence: 'Moderate' as const, certainty: 'Moderate-high' as const }
    const durability = durabilityScore(vehicle, seedSettings.durabilityWeights)
    expect(durability.score).toBeCloseTo(7.55)
    expect(purchasingScore(90, durability.score, seedSettings.decisionWeights).score).toBeCloseTo(83.475)
  })
  it('keeps incomplete fit visibly incomplete', () => {
    const evaluation = { items: { Headroom: { result: 'Pass', score: 8, note: '' } } } as Pick<FitEvaluation, 'items'>
    const score = fitScore(evaluation, seedSettings.driverFitWeights)
    expect(score).toEqual({ score: 80, completeness: .15 })
  })
  it('weights researched platform comfort and reports its completeness', () => {
    const vehicle = {
      ...seedVehicles[0],
      platformComfort: {
        Headroom: { score: 8, notes: 'Measured with the target roof' },
        'Legroom and knee clearance': { score: 6, notes: '' },
      },
    }
    expect(platformFitScore(vehicle, seedSettings.driverFitWeights)).toEqual({
      score: (8 * 10 * 15 + 6 * 10 * 20) / 35,
      completeness: .35,
      source: 'research',
    })
  })
  it('falls back to the provisional estimate when no comfort research is entered', () => {
    expect(platformFitScore(seedVehicles[0], seedSettings.driverFitWeights)).toEqual({
      score: 95, completeness: 1, source: 'estimate',
    })
  })
  it('adds empty platform comfort safely to older backups', () => {
    const { platformComfort: _platformComfort, ...olderVehicle } = seedVehicles[0]
    expect(vehicleSchema.parse(olderVehicle).platformComfort).toEqual({})
  })
  it('validates weights total 100 percent', () => {
    expect(validateWeights(seedSettings.driverFitWeights)).toBe(true)
    expect(validateWeights({ a: 90, b: 9 })).toBe(false)
  })
  it('does not allow unknown mandatory requirements to pass', () => {
    expect(mandatoryFailure(seedVehicles[0], seedSettings.requirements)).toBe(true)
  })
  it('calculates ownership fuel and loan without adding principal twice', () => {
    const result = ownershipCost({ annualMiles: 30000, mpg: 30, fuelPrice: 4.5, years: 1, price: 30000, downPayment: 3000, interestRate: 0, loanYears: 5 })
    expect(result.annualFuel).toBe(4500)
    expect(result.monthlyLoan).toBe(450)
    expect(result.loanInterest).toBe(0)
    expect(result.cashOutlay).toBe(34500)
  })
})
describe('VIN validation', () => {
  it('accepts a syntactically valid 17 character VIN and rejects prohibited characters', () => {
    expect(vinSchema.safeParse('1HGCM82633A004352').success).toBe(true)
    expect(vinSchema.safeParse('1HGCIO2633A004352').success).toBe(false)
    expect(vinSchema.safeParse('SHORT').success).toBe(false)
  })
})

describe('individual vehicle validation', () => {
  it('adds an unanswered salesperson questionnaire to older records', () => {
    const parsed = individualVehicleSchema.parse({
      id: 'vehicle-1', platformId: 'platform-1', year: 2023, mileage: null,
      advertisedPrice: null, negotiatedPrice: null, outTheDoorPrice: null, owners: null,
      createdAt: '2026-01-01', updatedAt: '2026-01-01',
    })
    expect(parsed.salespersonResponses).toEqual({})
  })
})
