// Armazenamento no navegador via IndexedDB (cabe muito mais que o localStorage, importante por causa das imagens).

const DB_NAME = 'mtg-card-generator'
const DB_VERSION = 1

let dbPromise = null

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB indisponível'))
        return
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('cards')) db.createObjectStore('cards', { keyPath: 'id' })
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta')
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }
  return dbPromise
}

async function run(storeName, mode, fn) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode)
    const request = fn(tx.objectStore(storeName))
    tx.oncomplete = () => resolve(request ? request.result : undefined)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function listCards() {
  const cards = (await run('cards', 'readonly', (s) => s.getAll())) ?? []
  return cards.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
}

export const putCard = (card) => run('cards', 'readwrite', (s) => s.put(card))

export const putCards = (cards) =>
  run('cards', 'readwrite', (s) => {
    cards.forEach((c) => s.put(c))
  })

export const deleteCard = (id) => run('cards', 'readwrite', (s) => s.delete(id))

export const loadDraft = () => run('meta', 'readonly', (s) => s.get('draft'))

export const saveDraft = (card) => run('meta', 'readwrite', (s) => s.put(card, 'draft'))

export const loadSettings = () => run('meta', 'readonly', (s) => s.get('settings'))

export const saveSettings = (settings) => run('meta', 'readwrite', (s) => s.put(settings, 'settings'))
