import { describe, expect, it } from 'vitest'
import { colorsFromCost, describeSymbol, parseManaCost, splitSymbols } from './mana'
import { createSampleCard, normalizeCard, sameContent, slugify } from './cards'
import { frameVars, themeKey } from './frames'
import { parseCollectionJson } from './files'
import { createDefaultSettings, customFontCss, fontVars, normalizeSettings } from './settings'

describe('settings', () => {
  it('normaliza valores inválidos', () => {
    const s = normalizeSettings({ titleFont: 'custom', bodyFont: 'nada', symbols: { R: 'javascript:alert(1)' } })
    expect(s.titleFont).toBe('cinzel')
    expect(s.bodyFont).toBe('eb-garamond')
    expect(s.symbols).toEqual({})
  })
  it('usa a fonte enviada quando escolhida', () => {
    const s = normalizeSettings({ titleFont: 'custom', customFonts: { title: { name: 'Minha', dataUrl: 'data:font/ttf;base64,AA' } } })
    expect(s.titleFont).toBe('custom')
    expect(fontVars(s)['--font-title']).toContain('MTGCustomTitle')
    expect(customFontCss(s)).toContain('@font-face')
    expect(customFontCss(createDefaultSettings())).toBe('')
  })
  it('frame style inválido volta ao clássico', () => {
    expect(normalizeCard({ frameStyle: 'xyz' }).frameStyle).toBe('classic')
    expect(normalizeCard({ frameStyle: 'fullart' }).frameStyle).toBe('fullart')
  })
})

describe('parseManaCost', () => {
  it('lê o formato com chaves', () => {
    expect(parseManaCost('{2}{R}{R}')).toEqual(['2', 'R', 'R'])
  })
  it('lê o formato curto', () => {
    expect(parseManaCost('2rr')).toEqual(['2', 'R', 'R'])
    expect(parseManaCost('10UU')).toEqual(['10', 'U', 'U'])
  })
  it('lê híbridos e X', () => {
    expect(parseManaCost('{X}{W/U}{2/G}')).toEqual(['X', 'W/U', '2/G'])
  })
  it('ignora lixo e vazio', () => {
    expect(parseManaCost('')).toEqual([])
    expect(parseManaCost('  ? ')).toEqual([])
  })
})

describe('colorsFromCost', () => {
  it('retorna cores na ordem WUBRG, incluindo híbridos', () => {
    expect(colorsFromCost(['G', '2', 'W/U'])).toEqual(['W', 'U', 'G'])
  })
})

describe('splitSymbols', () => {
  it('separa texto e símbolos', () => {
    expect(splitSymbols('{T}: Adicione {g}.')).toEqual([
      { type: 'symbol', value: 'T' },
      { type: 'text', value: ': Adicione ' },
      { type: 'symbol', value: 'G' },
      { type: 'text', value: '.' },
    ])
  })
  it('não transforma números soltos', () => {
    expect(splitSymbols('causa 2 de dano')).toEqual([{ type: 'text', value: 'causa 2 de dano' }])
  })
})

describe('describeSymbol', () => {
  it('reconhece os tipos', () => {
    expect(describeSymbol('T').kind).toBe('tap')
    expect(describeSymbol('R').kind).toBe('color')
    expect(describeSymbol('12').kind).toBe('generic')
    expect(describeSymbol('W/B').kind).toBe('hybrid')
    expect(describeSymbol('G/P').kind).toBe('phyrexian')
    expect(describeSymbol('??').kind).toBe('other')
  })
})

describe('frames', () => {
  it('escolhe o tema certo', () => {
    expect(themeKey([])).toBe('colorless')
    expect(themeKey([], 'Terreno Básico — Floresta')).toBe('land')
    expect(themeKey(['U'])).toBe('U')
    expect(themeKey(['W', 'U', 'B'])).toBe('multi')
  })
  it('duas cores geram moldura dividida', () => {
    expect(frameVars(['U', 'R'])['--bar-bg']).toContain('90deg')
  })
})

describe('cards', () => {
  it('normalizeCard descarta valores inválidos', () => {
    const c = normalizeCard({ name: 'X', colors: ['R', 'Z', 'W'], rarity: 'lendária', art: { src: 'https://x/y.png', zoom: 9 } })
    expect(c.colors).toEqual(['W', 'R'])
    expect(c.rarity).toBe('common')
    expect(c.art.src).toBeNull()
    expect(c.art.zoom).toBe(4)
  })
  it('normalizeCard rejeita não-objetos', () => {
    expect(normalizeCard(null)).toBeNull()
    expect(normalizeCard('carta')).toBeNull()
  })
  it('sameContent ignora id e datas', () => {
    const a = createSampleCard()
    expect(sameContent(a, { ...a, id: 'abc', updatedAt: 5 })).toBe(true)
    expect(sameContent(a, { ...a, name: 'Outro' })).toBe(false)
  })
  it('slugify', () => {
    expect(slugify('Dragão das Brasas!')).toBe('dragao-das-brasas')
    expect(slugify('')).toBe('carta')
  })
})

describe('parseCollectionJson', () => {
  it('aceita coleção, lista ou carta única', () => {
    const card = createSampleCard()
    expect(parseCollectionJson(JSON.stringify({ cards: [card, card] })).cards).toHaveLength(2)
    expect(parseCollectionJson(JSON.stringify([card])).cards).toHaveLength(1)
    const { cards: [one], settings } = parseCollectionJson(JSON.stringify(card))
    expect(settings).toBeNull()
    expect(one.id).toBeTruthy()
    expect(one.name).toBe(card.name)
  })
  it('lê fontes e símbolos quando o backup traz aparência', () => {
    const { cards, settings } = parseCollectionJson(
      JSON.stringify({ cards: [], settings: { bodyFont: 'spectral', symbols: { W: 'data:image/png;base64,AA', Z: 'data:image/png;base64,AA' } } }),
    )
    expect(cards).toHaveLength(0)
    expect(settings.bodyFont).toBe('spectral')
    expect(Object.keys(settings.symbols)).toEqual(['W'])
  })
  it('recusa JSON inválido', () => {
    expect(() => parseCollectionJson('{oops')).toThrow('inválido')
    expect(() => parseCollectionJson('[]')).toThrow('Nenhuma carta')
  })
})
