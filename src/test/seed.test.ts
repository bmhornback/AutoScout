import { describe, expect, it } from 'vitest'
import { seedVehicles } from '../database/seed'

describe('seed shortlist coverage', () => {
  it('includes all listed crossover, truck, and dream-classic platforms', () => {
    const models = new Set(seedVehicles.map((vehicle) => vehicle.model))
    const crossoverSuvs = ['Outback', 'Forester', 'RAV4', 'CX-50', 'Passport', 'CX-5', 'Outback Wilderness', 'Sportage', 'Tucson', '4Runner']
    const primaryReserveTrucks = ['Frontier', 'Tacoma', 'Ridgeline', 'Frontier (older)', 'Tacoma (older)', 'F-150', 'Tundra', 'Titan']
    const optionalTrucks = ['Colorado', 'Canyon', 'Ranger', 'Gladiator']
    const dreamClassics = ['Scout', 'K5 Blazer', 'Stepside', 'F-Series (classic)', 'Step Van']

    for (const model of [...crossoverSuvs, ...primaryReserveTrucks, ...optionalTrucks, ...dreamClassics]) {
      expect(models.has(model)).toBe(true)
    }

    expect(seedVehicles).toHaveLength(27)
  })
})
