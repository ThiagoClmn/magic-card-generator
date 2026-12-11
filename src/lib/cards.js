import { COLOR_ORDER } from './mana'

export const CARD_W = 375
export const CARD_H = 523

export const RARITIES = [
  { id: 'common', label: 'Comum' },
  { id: 'uncommon', label: 'Incomum' },
  { id: 'rare', label: 'Rara' },
  { id: 'mythic', label: 'Mítica' },
]

export const FRAME_STYLES = [
  { id: 'classic', label: 'Clássico' },
  { id: 'modern', label: 'Moderno' },
  { id: 'parchment', label: 'Pergaminho' },
  { id: 'fullart', label: 'Arte total' },
]

export const CREDIT_TYPES = [
  { id: 'illustration', label: 'Ilustração', prefix: 'Ilus.' },
  { id: 'photo', label: 'Foto', prefix: 'Foto:' },
]

export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createEmptyArt() {
  return { src: null, zoom: 1, posX: 50, posY: 50 }
}

export function createEmptyCard() {
  return {
    id: null,
    createdAt: null,
    updatedAt: null,
    frameStyle: 'classic',
    name: '',
    colors: [],
    manaCost: '',
    typeLine: '',
    rarity: 'common',
    rulesText: '',
    flavorText: '',
    power: '',
    toughness: '',
    artist: '',
    artCreditType: 'illustration',
    art: createEmptyArt(),
  }
}

export function createSampleCard() {
  return {
    ...createEmptyCard(),
    name: 'Dragão das Brasas',
    colors: ['R'],
    manaCost: '{3}{R}{R}',
    typeLine: 'Criatura — Dragão',
    rarity: 'rare',
    rulesText: 'Voar\n{R}: ~ recebe +1/+0 até o final do turno.\nQuando ~ entrar no campo de batalha, ele causa 2 de dano a qualquer alvo. (Um alvo pode ser uma criatura, um jogador ou um planeswalker.)',
    flavorText: 'Onde ele pousa, nem as cinzas ficam.',
    power: '5',
    toughness: '4',
  }
}

const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' ? String(v) : '')
const clamp = (n, min, max, fallback) => {
  const x = Number(n)
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : fallback
}

/** Valida e completa uma carta vinda do armazenamento ou de um JSON importado. */
export function normalizeCard(raw) {
  if (!raw || typeof raw !== 'object') return null
  const base = createEmptyCard()
  const art = raw.art && typeof raw.art === 'object' ? raw.art : {}
  const src = typeof art.src === 'string' && art.src.startsWith('data:image/') ? art.src : null

  return {
    ...base,
    id: typeof raw.id === 'string' && raw.id ? raw.id : null,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : null,
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : null,
    frameStyle: FRAME_STYLES.some((f) => f.id === raw.frameStyle) ? raw.frameStyle : base.frameStyle,
    name: str(raw.name, 120),
    colors: Array.isArray(raw.colors) ? COLOR_ORDER.filter((c) => raw.colors.includes(c)) : [],
    manaCost: str(raw.manaCost, 80),
    typeLine: str(raw.typeLine, 120),
    rarity: RARITIES.some((r) => r.id === raw.rarity) ? raw.rarity : base.rarity,
    rulesText: str(raw.rulesText),
    flavorText: str(raw.flavorText, 600),
    power: str(raw.power, 6),
    toughness: str(raw.toughness, 6),
    artist: str(raw.artist, 80),
    artCreditType: CREDIT_TYPES.some((c) => c.id === raw.artCreditType) ? raw.artCreditType : base.artCreditType,
    art: {
      src,
      zoom: clamp(art.zoom, 1, 4, 1),
      posX: clamp(art.posX, 0, 100, 50),
      posY: clamp(art.posY, 0, 100, 50),
    },
  }
}

const CONTENT_KEYS = [
  'frameStyle', 'name', 'colors', 'manaCost', 'typeLine', 'rarity', 'rulesText', 'flavorText',
  'power', 'toughness', 'artist', 'artCreditType', 'art',
]

/** Compara apenas o conteúdo (ignora id e datas). */
export function sameContent(a, b) {
  if (!a || !b) return false
  return CONTENT_KEYS.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]))
}

export function slugify(text) {
  return (text || 'carta')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'carta'
}
