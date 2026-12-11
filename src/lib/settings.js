// Preferências globais de aparência: fontes e símbolos personalizados (valem para todas as cartas).

export const CUSTOM_FONT_FAMILY = { title: 'MTGCustomTitle', body: 'MTGCustomBody' }

export const TITLE_FONTS = [
  { id: 'cinzel', label: 'Cinzel', family: "'Cinzel'", weight: 700, typeWeight: 600 },
  { id: 'cormorant-sc', label: 'Cormorant SC', family: "'Cormorant SC'", weight: 700, typeWeight: 700 },
  { id: 'alegreya-sc', label: 'Alegreya SC', family: "'Alegreya SC'", weight: 700, typeWeight: 700 },
  { id: 'marcellus-sc', label: 'Marcellus SC', family: "'Marcellus SC'", weight: 400, typeWeight: 400 },
  { id: 'im-fell', label: 'IM Fell English SC', family: "'IM Fell English SC'", weight: 400, typeWeight: 400 },
  { id: 'uncial', label: 'Uncial Antiqua', family: "'Uncial Antiqua'", weight: 400, typeWeight: 400 },
]

export const BODY_FONTS = [
  { id: 'eb-garamond', label: 'EB Garamond', family: "'EB Garamond'", weight: 400 },
  { id: 'crimson-pro', label: 'Crimson Pro', family: "'Crimson Pro'", weight: 400 },
  { id: 'alegreya', label: 'Alegreya', family: "'Alegreya'", weight: 400 },
  { id: 'libre-baskerville', label: 'Libre Baskerville', family: "'Libre Baskerville'", weight: 400 },
  { id: 'cormorant-garamond', label: 'Cormorant Garamond', family: "'Cormorant Garamond'", weight: 500 },
  { id: 'spectral', label: 'Spectral', family: "'Spectral'", weight: 400 },
]

// Símbolos que podem receber uma imagem própria.
export const SYMBOL_SLOTS = ['W', 'U', 'B', 'R', 'G', 'C', 'T', 'Q', 'X', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']

export function createDefaultSettings() {
  return {
    titleFont: 'cinzel',
    bodyFont: 'eb-garamond',
    customFonts: { title: null, body: null },
    symbols: {},
  }
}

function normalizeCustomFont(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (typeof raw.dataUrl !== 'string' || !raw.dataUrl.startsWith('data:')) return null
  return { name: typeof raw.name === 'string' ? raw.name.slice(0, 120) : 'Fonte', dataUrl: raw.dataUrl }
}

export function normalizeSettings(raw) {
  const base = createDefaultSettings()
  if (!raw || typeof raw !== 'object') return base

  const customFonts = {
    title: normalizeCustomFont(raw.customFonts?.title),
    body: normalizeCustomFont(raw.customFonts?.body),
  }

  const symbols = {}
  if (raw.symbols && typeof raw.symbols === 'object') {
    for (const slot of SYMBOL_SLOTS) {
      const v = raw.symbols[slot]
      if (typeof v === 'string' && v.startsWith('data:image/')) symbols[slot] = v
    }
  }

  const pick = (value, list, role) => {
    if (value === 'custom' && customFonts[role]) return 'custom'
    return list.some((f) => f.id === value) ? value : list[0].id
  }

  return {
    titleFont: pick(raw.titleFont, TITLE_FONTS, 'title'),
    bodyFont: pick(raw.bodyFont, BODY_FONTS, 'body'),
    customFonts,
    symbols,
  }
}

/** Variáveis CSS de fonte aplicadas na carta. */
export function fontVars(settings) {
  const title =
    settings.titleFont === 'custom' && settings.customFonts.title
      ? { family: `'${CUSTOM_FONT_FAMILY.title}', 'Cinzel'`, weight: 400, typeWeight: 400 }
      : TITLE_FONTS.find((f) => f.id === settings.titleFont) ?? TITLE_FONTS[0]
  const body =
    settings.bodyFont === 'custom' && settings.customFonts.body
      ? { family: `'${CUSTOM_FONT_FAMILY.body}', 'EB Garamond'`, weight: 400 }
      : BODY_FONTS.find((f) => f.id === settings.bodyFont) ?? BODY_FONTS[0]
  return {
    '--font-title': `${title.family}, Georgia, serif`,
    '--title-weight': title.weight,
    '--type-weight': title.typeWeight,
    '--font-body': `${body.family}, Georgia, serif`,
    '--body-weight': body.weight,
  }
}

/** Regras @font-face das fontes enviadas pelo usuário. */
export function customFontCss(settings) {
  return ['title', 'body']
    .filter((role) => settings.customFonts[role])
    .map(
      (role) =>
        `@font-face { font-family: '${CUSTOM_FONT_FAMILY[role]}'; src: url("${settings.customFonts[role].dataUrl}"); font-display: block; }`,
    )
    .join('\n')
}
