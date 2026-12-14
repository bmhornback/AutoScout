import Dexie, { type EntityTable } from 'dexie'
import type { BackupPayload, Dealership, DealershipVisit, FitEvaluation, IndividualVehicle, Photo, PhotoBackup, Settings, TestDrive, Vehicle } from '../domain/models'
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
    this.version(2).stores({
      vehicles: 'id, manufacturer, model, status, updatedAt',
      individualVehicles: 'id, platformId, vin, dealershipId, evaluationStatus',
      evaluations: 'id, individualVehicleId, date', testDrives: 'id, individualVehicleId, date',
      dealerships: 'id, name', visits: 'id, dealershipId, date',
      photos: 'id, individualVehicleId, category', settings: 'id',
    }).upgrade((transaction) => Promise.all([
      transaction.table<Vehicle>('vehicles').toCollection().modify((vehicle) => {
        vehicle.platformComfort ??= {}
      }),
      transaction.table<IndividualVehicle>('individualVehicles').toCollection().modify((vehicle) => {
        vehicle.salespersonResponses ??= {}
      }),
    ]))
    this.version(3).stores({
      vehicles: 'id, manufacturer, model, status, updatedAt',
      individualVehicles: 'id, platformId, vin, dealershipId, evaluationStatus',
      evaluations: 'id, individualVehicleId, date', testDrives: 'id, individualVehicleId, date',
      dealerships: 'id, name', visits: 'id, dealershipId, date',
      photos: 'id, individualVehicleId, category', settings: 'id',
    }).upgrade(async (transaction) => {
      const vehiclesTable = transaction.table<Vehicle>('vehicles')
      const existing = await vehiclesTable.toArray()
      const existingIds = new Set(existing.map((vehicle) => vehicle.id))
      const missingSeeds = seedVehicles.filter((vehicle) => !existingIds.has(vehicle.id))
      if (missingSeeds.length) await vehiclesTable.bulkAdd(missingSeeds)
    })
    this.on('populate', () => {
      void this.vehicles.bulkAdd(seedVehicles)
      void this.settings.add(seedSettings)
    })
  }
  async exportAll(): Promise<BackupPayload> {
    const [vehicles, individualVehicles, evaluations, testDrives, dealerships, visits, settings, photos] = await Promise.all([
      this.vehicles.toArray(), this.individualVehicles.toArray(), this.evaluations.toArray(),
      this.testDrives.toArray(), this.dealerships.toArray(), this.visits.toArray(), this.settings.toArray(),
      this.photos.toArray(),
    ])
    const photoBackups: PhotoBackup[] = await Promise.all(photos.map(async (photo) => ({
      id: photo.id,
      individualVehicleId: photo.individualVehicleId,
      category: photo.category,
      name: photo.name,
      mimeType: photo.blob.type,
      dataUrl: await blobToDataUrl(photo.blob),
      createdAt: photo.createdAt,
    })))
    return { schemaVersion: 1, exportedAt: new Date().toISOString(), vehicles, individualVehicles, evaluations, testDrives, dealerships, visits, settings, photos: photoBackups }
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
    if (overwrite) await this.photos.clear()
    if (payload.photos) {
      await this.photos.bulkPut(await Promise.all(payload.photos.map(async (photo) => ({
        id: photo.id,
        individualVehicleId: photo.individualVehicleId,
        category: photo.category,
        name: photo.name,
        blob: await dataUrlToBlob(photo.dataUrl, photo.mimeType),
        createdAt: photo.createdAt,
      }))))
    }
  }
}
export const db = new AutoScoutDatabase()

async function blobToDataUrl(blob: Blob): Promise<string> {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read photo'))
    reader.readAsDataURL(blob)
  })
}

async function dataUrlToBlob(dataUrl: string, mimeType: string): Promise<Blob> {
  const response = await fetch(dataUrl)
  return await response.blob().then((blob) => blob.type ? blob : new Blob([blob], { type: mimeType }))
}
