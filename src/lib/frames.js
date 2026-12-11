import { COLOR_ORDER } from './mana'

// Temas de moldura (design próprio). frame/dark: borda colorida; bar: faixas de nome e tipo; box: caixa de texto.
export const THEMES = {
  W: { frame: '#e9e1c4', dark: '#bfb084', bar: '#f7f2e2', box: '#f5f0e2' },
  U: { frame: '#2f7dc0', dark: '#134a80', bar: '#d4e6f4', box: '#e2eef7' },
  B: { frame: '#3d3538', dark: '#151213', bar: '#d9d1cd', box: '#e2dcd9' },
  R: { frame: '#d1532f', dark: '#8a220f', bar: '#f5d8c9', box: '#f5e5dc' },
  G: { frame: '#3c8849', dark: '#1b5025', bar: '#d6e8cf', box: '#e2eddd' },
  multi: { frame: '#dcbb5f', dark: '#9f7b25', bar: '#f6e9c0', box: '#f7f0da' },
  colorless: { frame: '#bcc1c6', dark: '#78808a', bar: '#eef0f2', box: '#eff1f2' },
  land: { frame: '#a98c66', dark: '#62492e', bar: '#f0e6d7', box: '#f3ece1' },
}

const TEXTURE =
  'radial-gradient(ellipse at 25% 15%, rgba(255,255,255,.22), transparent 55%), ' +
  'repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 2px, transparent 2px 6px)'

function isLand(typeLine) {
  return /\b(terreno|land)\b/i.test(typeLine ?? '')
}

/** Retorna o tema base escolhido para uma combinação de cores. */
export function themeKey(colors = [], typeLine = '') {
  const valid = COLOR_ORDER.filter((c) => colors.includes(c))
  if (valid.length === 0) return isLand(typeLine) ? 'land' : 'colorless'
  if (valid.length === 1) return valid[0]
  if (valid.length === 2) return valid.join('')
  return 'multi'
}

/** Variáveis CSS usadas pelo componente da carta. */
export function frameVars(colors = [], typeLine = '') {
  const valid = COLOR_ORDER.filter((c) => colors.includes(c))

  if (valid.length === 2) {
    const [a, b] = valid.map((c) => THEMES[c])
    return {
      '--frame-bg': `${TEXTURE}, linear-gradient(90deg, ${a.frame} 0%, ${a.dark} 44%, ${b.dark} 56%, ${b.frame} 100%)`,
      '--bar-bg': `linear-gradient(90deg, ${a.bar}, ${b.bar})`,
      '--box-bg': `linear-gradient(90deg, ${a.box}, ${b.box})`,
      '--pin': `linear-gradient(90deg, ${a.frame}, ${b.frame})`,
      '--pin-solid': a.frame,
    }
  }

  const key = themeKey(valid, typeLine)
  const t = THEMES[key]
  return {
    '--frame-bg': `${TEXTURE}, linear-gradient(160deg, ${t.frame}, ${t.dark})`,
    '--bar-bg': `linear-gradient(180deg, ${t.bar}, ${t.bar})`,
    '--box-bg': t.box,
    '--pin': t.frame,
    '--pin-solid': t.frame,
  }
}
