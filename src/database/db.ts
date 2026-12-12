import Dexie, { type EntityTable } from 'dexie'
import type { BackupPayload, Dealership, DealershipVisit, FitEvaluation, IndividualVehicle, Photo, Settings, TestDrive, Vehicle } from '../domain/models'
import { seedSettings, seedVehicles } from './seed'

class AutoScoutDatabase extends Dexie {
  vehicles!: EntityTable<Vehicle, 'id'>
  individualVehicles!: EntityTable<IndividualVehicle, 'id'>
  evaluations!: EntityTable<FitEvaluation, 'id'>
  testDrives!: EntityTable<TestDrive, 'id'>
  dealerships!: EntityTable<Dealership, 'id'>
  visits!: EntityTable<DealershipVisit, 'id'>
  photos!: EntityTable<Photo, 'id'>
  settings!: EntityTable<Settings, 'id'>
  constructor() {
    super('AutoScout')
    this.version(1).stores({
      vehicles: 'id, manufacturer, model, status, updatedAt',
      individualVehicles: 'id, platformId, vin, dealershipId, evaluationStatus',
      evaluations: 'id, individualVehicleId, date', testDrives: 'id, individualVehicleId, date',
      dealerships: 'id, name', visits: 'id, dealershipId, date',
      photos: 'id, individualVehicleId, category', settings: 'id',
    })
    this.on('populate', () => {
      void this.vehicles.bulkAdd(seedVehicles)
      void this.settings.add(seedSettings)
    })
  }
  async exportAll(): Promise<BackupPayload> {
    const [vehicles, individualVehicles, evaluations, testDrives, dealerships, visits, settings] = await Promise.all([
      this.vehicles.toArray(), this.individualVehicles.toArray(), this.evaluations.toArray(),
      this.testDrives.toArray(), this.dealerships.toArray(), this.visits.toArray(), this.settings.toArray(),
    ])
    return { schemaVersion: 1, exportedAt: new Date().toISOString(), vehicles, individualVehicles, evaluations, testDrives, dealerships, visits, settings }
  }
  async restore(payload: BackupPayload, overwrite = false) {
    if (payload.schemaVersion !== 1) throw new Error('This backup version is not supported.')
    if (overwrite) await Promise.all(this.tables.map((table) => table.clear()))
    await this.vehicles.bulkPut(payload.vehicles)
    await this.individualVehicles.bulkPut(payload.individualVehicles)
    await this.evaluations.bulkPut(payload.evaluations)
    await this.testDrives.bulkPut(payload.testDrives)
    await this.dealerships.bulkPut(payload.dealerships)
    await this.visits.bulkPut(payload.visits)
    await this.settings.bulkPut(payload.settings)
  }
}
export const db = new AutoScoutDatabase()
