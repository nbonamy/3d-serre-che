// Each type of ride keeps its twenty best runs on this browser. Metadata
// and replays use different stores so opening the list reads no frames.
export function rank(current, { runId: id, name, value, metric }) {
  const prior = current.findIndex((run) => run.id === id)
  if (prior >= 0) return { records: current, rank: prior + 1, insert: false }
  const records = [...current, { id, name, value }]
  records.sort((a, b) => (metric === 'points' ? b.value - a.value : a.value - b.value))
  const remove = records.length > 20 ? records.pop().id : null
  if (remove === id) return { records: current, rank: null, insert: false }
  return { records, rank: records.findIndex((run) => run.id === id) + 1, insert: true, remove }
}

export function scores(records, scope, owner, limit) {
  return records
    .map((entry, i) => ({ ...entry, rank: i + 1, mine: entry.name === owner, hasGhost: true }))
    .filter((entry) => scope === 'all' || entry.mine)
    .slice(0, limit)
}

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('serre-che.records', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('boards')
      req.result.createObjectStore('ghosts')
    }
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
}

async function transaction(store, key, update) {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const tx = update ? db.transaction(['boards', 'ghosts'], 'readwrite') : db.transaction(store)
      const req = tx.objectStore(store).get(key)
      let result
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(tx.error)
      req.onsuccess = () => {
        try {
          result = update ? update(req.result, tx) : req.result
        } catch (error) {
          reject(error)
          try {
            tx.abort()
          } catch {
            // An interruption may have already aborted the transaction.
          }
        }
      }
    })
  } finally {
    db.close()
  }
}

const initialsKey = 'serre-che.initials'
let initials = ''
export const records = {
  get name() {
    try {
      return localStorage.getItem(initialsKey) || initials
    } catch {
      return initials
    }
  },
  async save(run) {
    // A concurrent save from another tab cannot separate a ghost from its row.
    const receipt = await transaction('boards', run.board, (current = [], tx) => {
      const result = rank(current, run)
      if (result.insert) {
        const ghosts = tx.objectStore('ghosts')
        ghosts.put(run.ghost, run.runId)
        if (result.remove) ghosts.delete(result.remove)
        tx.objectStore('boards').put(result.records, run.board)
      }
      return { rank: result.rank }
    })
    initials = run.name
    try {
      localStorage.setItem(initialsKey, initials)
    } catch {
      /* Session only. */
    }
    return receipt
  },
  async list({ board, scope, limit }) {
    const rows = await transaction('boards', board)
    return { scores: scores(rows ?? [], scope, this.name, limit) }
  },
  async ghost(id) {
    return { ghost: await transaction('ghosts', id) }
  },
}
