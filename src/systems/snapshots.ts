// Keep photos out of the synchronous adventure save. Negative ids live only in this page.
interface Frame { title: string; taken: number; png: Blob; hud?: Blob }
export interface Snapshot extends Frame { id: number }

const temporary = new Map<number, Snapshot>()
let nextTemporary = -1
const storeName = 'photos'
const pageSize = 8

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('meowventure.snapshots', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function access<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => () => T) {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode)
      tx.onabort = () => reject(tx.error)
      const result = work(tx.objectStore(storeName))
      // Request success alone doesn't guarantee that the bytes fit on disk.
      tx.oncomplete = () => resolve(result())
    })
  } finally {
    db.close()
  }
}

async function save(frame: Frame) {
  try {
    return await access('readwrite', store => {
      store.add(frame)
      return () => true
    })
  } catch {
    const id = nextTemporary--
    temporary.set(id, { ...frame, id })
    return false
  }
}

function encode(canvas: HTMLCanvasElement) {
  // Some browsers schedule HTMLCanvasElement.toBlob only during idle time.
  // A continuously rendering game may leave no idle time for either layer.
  if (typeof OffscreenCanvas !== 'undefined' && 'convertToBlob' in OffscreenCanvas.prototype) {
    const copy = new OffscreenCanvas(canvas.width, canvas.height)
    const ctx = copy.getContext('2d')
    if (ctx) {
      ctx.drawImage(canvas, 0, 0)
      return copy.convertToBlob()
    }
  }
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')))
  })
}

// Keep the clean frame and transparent HUD in one record. Older shots have no HUD.
let writing = Promise.resolve()
export function capture(canvas: HTMLCanvasElement, title: string, layer: HTMLCanvasElement) {
  const taken = Date.now()
  const encoded = Promise.all([encode(canvas), encode(layer)])
  // Start encoding on every press, but commit in shutter order even if a later frame encodes first.
  const previous = writing
  const result = encoded.then(([png, hud]) => previous.then(() => save({ title, taken, png, hud })))
  writing = Promise.allSettled([previous, result]).then(() => {})
  return result
}

export async function removeSnapshot(id: number) {
  if (id < 0) return temporary.delete(id)
  return access('readwrite', store => {
    store.delete(id)
    return () => true
  })
}

export async function readSnapshots(requested: number) {
  // A player may open the gallery immediately after a shot, before the PNG is committed.
  await writing
  const local = [...temporary.values()].reverse()
  function locate(count: number) {
    const pages = Math.max(1, Math.ceil((count + local.length) / pageSize))
    const page = Math.max(0, Math.min(requested, pages - 1))
    const start = page * pageSize
    return { pages, page, start, shots: local.slice(start, start + pageSize) }
  }
  try {
    return await access('readonly', store => {
      const count = store.count()
      let result: ReturnType<typeof locate>
      count.onsuccess = () => {
        result = locate(count.result)
        if (result.shots.length === pageSize) return
        // Read only this page of full-resolution blobs, newest first.
        let skip = Math.max(0, result.start - local.length)
        const cursor = store.openCursor(null, 'prev')
        cursor.onsuccess = () => {
          const row = cursor.result
          if (!row) return
          if (skip) {
            row.advance(skip)
            skip = 0
            return
          }
          result.shots.push(row.value)
          if (result.shots.length < pageSize) row.continue()
        }
      }
      return () => ({ ...result, readable: true })
    })
  } catch {
    return { ...locate(0), readable: false }
  }
}
