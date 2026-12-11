import { describeSymbol } from '../lib/mana'
import { useSettings } from '../lib/SettingsContext'

function TapIcon({ flip }) {
  return (
    <svg viewBox="0 0 24 24" className="mana-icon" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
      <path d="M6.5 18.5V11a4.5 4.5 0 0 1 4.5-4.5h4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M14 2.6 19.6 6.5 14 10.4z" fill="currentColor" />
    </svg>
  )
}

/** Símbolo de mana redondo. `cost` adiciona a sombra usada no custo do canto superior. */
export default function ManaSymbol({ symbol, cost = false, className = '', builtIn = false }) {
  const settings = useSettings()
  const custom = builtIn ? null : settings.symbols?.[String(symbol).toUpperCase()]
  if (custom) {
    const classes = ['mana', 'mana-custom', cost ? 'mana-cost' : '', className].filter(Boolean).join(' ')
    return <span className={classes} style={{ backgroundImage: `url("${custom}")` }} role="img" aria-label={`{${symbol}}`} />
  }

  const d = describeSymbol(symbol)
  const classes = ['mana', `mana-${d.kind}`, cost ? 'mana-cost' : '', className].filter(Boolean).join(' ')

  let content
  if (d.kind === 'tap' || d.kind === 'untap') {
    content = <TapIcon flip={d.kind === 'untap'} />
  } else if (d.kind === 'hybrid') {
    content = (
      <>
        <span className="mana-hy mana-hy-a">{d.parts[0]}</span>
        <span className="mana-hy mana-hy-b">{d.parts[1]}</span>
      </>
    )
  } else {
    content = (
      <span className="mana-label" style={{ fontSize: d.label.length > 1 ? '0.5em' : '0.62em' }}>
        {d.label}
      </span>
    )
  }

  return (
    <span className={classes} style={{ background: d.background, color: d.color }} role="img" aria-label={`{${symbol}}`}>
      {content}
    </span>
  )
}
