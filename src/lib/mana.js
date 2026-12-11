// Utilitários para custo de mana e símbolos dentro do texto da carta.

export const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G']

export const COLOR_NAMES = {
  W: 'Branco',
  U: 'Azul',
  B: 'Preto',
  R: 'Vermelho',
  G: 'Verde',
}

// Paleta própria dos símbolos (fundo / letra).
export const SYMBOL_COLORS = {
  W: { bg: '#f4eed6', fg: '#6a5826' },
  U: { bg: '#a7d0ec', fg: '#123f61' },
  B: { bg: '#4a4247', fg: '#eee6ea' },
  R: { bg: '#f09c7f', fg: '#6f1a08' },
  G: { bg: '#9bcfa3', fg: '#18502a' },
  C: { bg: '#d3cfcb', fg: '#2c2926' },
}

/**
 * Converte um custo digitado em uma lista de símbolos.
 * Aceita "{2}{R}{R}", "2RR", "{W/U}{W/U}" ou misturas.
 */
export function parseManaCost(input) {
  if (!input) return []
  const tokens = []
  const re = /\{([^{}]+)\}|(\d+)|([WUBRGCXYZS])/gi
  let m
  while ((m = re.exec(input))) {
    const token = (m[1] ?? m[2] ?? m[3]).trim().toUpperCase()
    if (token) tokens.push(token)
  }
  return tokens
}

/** Divide um texto em pedaços de texto puro e símbolos entre chaves. */
export function splitSymbols(text) {
  const parts = []
  if (!text) return parts
  const re = /\{([^{}]{1,6})\}/g
  let last = 0
  let m
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ type: 'text', value: text.slice(last, m.index) })
    parts.push({ type: 'symbol', value: m[1].trim().toUpperCase() })
    last = re.lastIndex
  }
  if (last < text.length) parts.push({ type: 'text', value: text.slice(last) })
  return parts
}

/** Cores presentes num custo (inclui metades de símbolos híbridos), na ordem WUBRG. */
export function colorsFromCost(tokens) {
  const found = new Set()
  for (const token of tokens) {
    for (const part of token.split('/')) {
      if (COLOR_ORDER.includes(part)) found.add(part)
    }
  }
  return COLOR_ORDER.filter((c) => found.has(c))
}

function partBackground(part) {
  return (SYMBOL_COLORS[part] ?? SYMBOL_COLORS.C).bg
}

/** Descreve como desenhar um símbolo. */
export function describeSymbol(token) {
  const t = String(token).toUpperCase()

  if (t === 'T' || t === 'Q') {
    return {
      kind: t === 'T' ? 'tap' : 'untap',
      label: '',
      background: SYMBOL_COLORS.C.bg,
      color: SYMBOL_COLORS.C.fg,
    }
  }

  if (SYMBOL_COLORS[t]) {
    return { kind: 'color', label: t, background: SYMBOL_COLORS[t].bg, color: SYMBOL_COLORS[t].fg }
  }

  if (/^\d+$/.test(t) || /^[XYZ]$/.test(t) || t === '½') {
    return { kind: 'generic', label: t, background: SYMBOL_COLORS.C.bg, color: SYMBOL_COLORS.C.fg }
  }

  const parts = t.split('/')
  if (parts.length === 2) {
    const [a, b] = parts
    if (b === 'P' && SYMBOL_COLORS[a]) {
      return {
        kind: 'phyrexian',
        label: 'Φ',
        background: SYMBOL_COLORS[a].bg,
        color: SYMBOL_COLORS[a].fg,
      }
    }
    const valid = (p) => SYMBOL_COLORS[p] || /^\d+$/.test(p)
    if (valid(a) && valid(b)) {
      return {
        kind: 'hybrid',
        parts: [a, b],
        label: `${a}/${b}`,
        background: `linear-gradient(135deg, ${partBackground(a)} 50%, ${partBackground(b)} 50%)`,
        color: '#1d1b1a',
      }
    }
  }

  return { kind: 'other', label: t, background: SYMBOL_COLORS.C.bg, color: SYMBOL_COLORS.C.fg }
}
