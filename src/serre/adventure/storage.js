export const passportKey = 'serre-che.passport.v1'
export const albumLimit = 24

// Keep the JPEGs out of localStorage. Check capacity and add photos in the
// same transaction so simultaneous tabs can't evict or replace other shots.
export async function photoTransaction(mode, action) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('serre-che.album', 1)
    let absent = false
    req.onupgradeneeded = () => {
      // Reading a blank Passport should not create a database.
      if (mode === 'readonly') {
        absent = true
        req.transaction.abort()
      } else req.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => absent ? resolve(null) : reject(req.error)
  })
  if (!db) return []
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('photos', mode)
      let result
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(tx.error)
      action(tx.objectStore('photos'), value => { result = value })
    })
  } finally { db.close() }
}

export function readPhotos() {
  return photoTransaction('readonly', (store, done) => {
    const req = store.getAll()
    req.onsuccess = () => done(req.result)
  })
}
