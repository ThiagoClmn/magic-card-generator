import { toPng } from 'html-to-image'
import { normalizeCard, slugify, uid } from './cards'
import { normalizeSettings } from './settings'

/** Lê uma imagem do computador e reduz para no máximo `maxSize` px no lado maior. */
export async function readImageFile(file, maxSize = 1600) {
  if (!file || !file.type.startsWith('image/')) throw new Error('O arquivo precisa ser uma imagem.')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Não foi possível abrir essa imagem.'))
      el.src = url
    })
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
    return canvas.toDataURL(type, 0.9)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function triggerDownload(href, filename) {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/** Gera o PNG da carta (3x a resolução de tela, ~1125×1569 px). */
export async function downloadCardPng(node, name) {
  if (!node) throw new Error('Carta não encontrada.')
  if (document.fonts?.ready) await document.fonts.ready
  const dataUrl = await toPng(node, { pixelRatio: 3 })
  triggerDownload(dataUrl, `${slugify(name)}.png`)
}

export function downloadCollectionJson(cards, settings = null) {
  const payload = {
    app: 'mtg-card-generator',
    version: 2,
    exportedAt: new Date().toISOString(),
    cards,
    ...(settings ? { settings } : {}),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const date = new Date().toISOString().slice(0, 10)
  triggerDownload(url, `colecao-mtg-${date}.json`)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Lê um backup: coleção exportada (com ou sem fontes/símbolos), lista de cartas ou uma carta só.
 * Retorna { cards, settings } (settings é null quando o arquivo não traz aparência).
 */
export function parseCollectionJson(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Arquivo JSON inválido.')
  }
  const hasSettings = data && typeof data === 'object' && !Array.isArray(data) && data.settings && typeof data.settings === 'object'
  const list = Array.isArray(data) ? data : Array.isArray(data?.cards) ? data.cards : hasSettings ? [] : [data]
  const now = Date.now()
  const cards = list
    .map(normalizeCard)
    .filter(Boolean)
    .map((c, i) => ({
      ...c,
      id: c.id ?? uid(),
      createdAt: c.createdAt ?? now,
      updatedAt: c.updatedAt ?? now - i,
    }))
  const settings = hasSettings ? normalizeSettings(data.settings) : null
  if (cards.length === 0 && !settings) throw new Error('Nenhuma carta encontrada no arquivo.')
  return { cards, settings }
}

const FONT_TYPES = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' }
const MAX_FONT_BYTES = 4 * 1024 * 1024

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** Lê um arquivo de fonte (.ttf, .otf, .woff, .woff2) e confere se o navegador consegue usá-lo. */
export async function readFontFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  if (!FONT_TYPES[ext]) throw new Error('Use um arquivo .ttf, .otf, .woff ou .woff2.')
  if (file.size > MAX_FONT_BYTES) throw new Error('Fonte muito grande (máximo 4 MB).')
  const buffer = await file.arrayBuffer()
  try {
    await new FontFace('mtg-font-check', buffer).load()
  } catch {
    throw new Error('Não foi possível ler essa fonte.')
  }
  const dataUrl = await blobToDataUrl(new Blob([buffer], { type: FONT_TYPES[ext] }))
  const name = file.name.replace(/\.[^.]+$/, '')
  return { name, dataUrl }
}

/** Lê a imagem de um símbolo. SVG fica como está; outras imagens viram PNG de até 160 px. */
export async function readSymbolFile(file) {
  if (file.type === 'image/svg+xml') {
    if (file.size > 300 * 1024) throw new Error('SVG muito grande (máximo 300 KB).')
    return blobToDataUrl(file)
  }
  if (!file.type.startsWith('image/')) throw new Error('O arquivo precisa ser uma imagem.')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Não foi possível abrir essa imagem.'))
      el.src = url
    })
    const scale = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}
