import type { Photo } from '../domain/models'

export async function compressPhoto(file: File, individualVehicleId: string, category: string): Promise<Photo> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('Unable to compress photo')), 'image/jpeg', 0.8))
  bitmap.close()
  return { id: crypto.randomUUID(), individualVehicleId, category, name: file.name, blob, createdAt: new Date().toISOString() }
}
