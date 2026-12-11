import { Fragment, forwardRef, useLayoutEffect, useRef, useState } from 'react'
import { parseManaCost, splitSymbols } from '../lib/mana'
import { frameVars } from '../lib/frames'
import { fontVars } from '../lib/settings'
import { useSettings } from '../lib/SettingsContext'
import { CREDIT_TYPES } from '../lib/cards'
import { useFontsVersion } from '../hooks/useFontsVersion'
import ManaSymbol from './ManaSymbol'

/** Linha única que diminui a fonte até caber. */
function FitLine({ text, max, min, className, fontsVersion }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const fit = () => {
      let size = max
      el.style.fontSize = `${size}px`
      while (el.scrollWidth > el.clientWidth && size > min) {
        size -= 0.5
        el.style.fontSize = `${size}px`
      }
    }
    fit()
    // A largura muda quando o custo de mana ou a raridade mudam: reajusta.
    let lastWidth = el.clientWidth
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth
        fit()
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [text, max, min, fontsVersion])
  return (
    <div ref={ref} className={className}>
      {text}
    </div>
  )
}

function renderSymbols(text, keyPrefix) {
  return splitSymbols(text).map((part, i) =>
    part.type === 'symbol' ? (
      <ManaSymbol key={`${keyPrefix}-${i}`} symbol={part.value} />
    ) : (
      <Fragment key={`${keyPrefix}-${i}`}>{part.value}</Fragment>
    ),
  )
}

/** Parágrafo de regras: troca ~ pelo nome, deixa (lembretes) em itálico e desenha {símbolos}. */
function RulesParagraph({ text, cardName }) {
  const withName = text.replaceAll('~', cardName || 'esta carta')
  const segments = withName.split(/(\([^)]*\))/g).filter(Boolean)
  return (
    <p>
      {segments.map((seg, i) =>
        seg.startsWith('(') ? (
          <i key={i} className="mtg-reminder">
            {renderSymbols(seg, i)}
          </i>
        ) : (
          <Fragment key={i}>{renderSymbols(seg, i)}</Fragment>
        ),
      )}
    </p>
  )
}

function RulesBox({ card, hasPT, fontsVersion }) {
  const boxRef = useRef(null)
  const innerRef = useRef(null)
  const paragraphs = card.rulesText.split('\n').filter((p) => p.trim() !== '')
  const flavor = card.flavorText.trim()

  useLayoutEffect(() => {
    const box = boxRef.current
    const inner = innerRef.current
    if (!box || !inner) return
    const cs = getComputedStyle(box)
    const available = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
    let size = 15.5
    inner.style.fontSize = `${size}px`
    while (inner.offsetHeight > available && size > 7) {
      size -= 0.25
      inner.style.fontSize = `${size}px`
    }
  }, [card.rulesText, card.flavorText, card.name, hasPT, fontsVersion])

  return (
    <div ref={boxRef} className={`mtg-textbox${hasPT ? ' has-pt' : ''}`}>
      <div ref={innerRef} className="mtg-textbox-inner">
        {paragraphs.length > 0 && (
          <div className="mtg-rules">
            {paragraphs.map((p, i) => (
              <RulesParagraph key={i} text={p} cardName={card.name} />
            ))}
          </div>
        )}
        {paragraphs.length > 0 && flavor && <div className="mtg-divider" />}
        {flavor && <div className="mtg-flavor">{flavor}</div>}
      </div>
    </div>
  )
}

function ArtBox({ art, interactive, onChange, onRequestUpload, onDropFile }) {
  const ref = useRef(null)
  const drag = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [dropHover, setDropHover] = useState(false)

  const dropHandlers = interactive
    ? {
        onDragOver: (e) => {
          e.preventDefault()
          setDropHover(true)
        },
        onDragLeave: () => setDropHover(false),
        onDrop: (e) => {
          e.preventDefault()
          setDropHover(false)
          const file = e.dataTransfer.files?.[0]
          if (file) onDropFile?.(file)
        },
      }
    : {}

  if (!art.src) {
    return (
      <div
        className={`mtg-art mtg-art-empty${interactive ? ' is-interactive' : ''}${dropHover ? ' is-drop' : ''}`}
        onClick={interactive ? onRequestUpload : undefined}
        {...dropHandlers}
      >
        {interactive && (
          <span className="mtg-art-hint">
            Clique ou arraste uma imagem
            <br />
            para a arte da carta
          </span>
        )}
      </div>
    )
  }

  const onPointerDown = (e) => {
    if (!interactive) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, posX: art.posX, posY: art.posY }
    setDragging(true)
  }
  const onPointerMove = (e) => {
    if (!drag.current) return
    const rect = ref.current.getBoundingClientRect()
    const speed = 1.2 / Math.max(1, art.zoom * 0.75)
    const dx = ((e.clientX - drag.current.x) / rect.width) * 100 * speed
    const dy = ((e.clientY - drag.current.y) / rect.height) * 100 * speed
    const clamp = (v) => Math.min(100, Math.max(0, v))
    onChange?.({ posX: clamp(drag.current.posX - dx), posY: clamp(drag.current.posY - dy) })
  }
  const endDrag = () => {
    drag.current = null
    setDragging(false)
  }

  const origin = `${art.posX}% ${art.posY}%`
  return (
    <div
      ref={ref}
      className={`mtg-art${interactive ? ' is-interactive' : ''}${dragging ? ' is-dragging' : ''}${dropHover ? ' is-drop' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      title={interactive ? 'Arraste para reposicionar a arte' : undefined}
      {...dropHandlers}
    >
      <img
        src={art.src}
        alt=""
        draggable={false}
        style={{ objectPosition: origin, transformOrigin: origin, transform: `scale(${art.zoom})` }}
      />
    </div>
  )
}

function RarityGem({ rarity }) {
  return <span className={`mtg-gem mtg-gem-${rarity}`} aria-label={rarity} />
}

const formatType = (t) => t.replace(/\s+-{1,2}\s+/g, ' — ')

/**
 * A carta em si, em tamanho fixo de 375×523 px (proporção 63×88 mm).
 * Com `interactive`, a arte aceita clique, arrastar e soltar imagem.
 */
const CardPreview = forwardRef(function CardPreview(
  { card, interactive = false, onArtChange, onArtRequest, onArtFile },
  ref,
) {
  const fontsVersion = useFontsVersion()
  const settings = useSettings()
  const fonts = fontVars(settings)
  const fontKey = `${fonts['--font-title']}|${fonts['--font-body']}|${fontsVersion}`
  const cost = parseManaCost(card.manaCost)
  const hasPT = card.power.trim() !== '' || card.toughness.trim() !== ''
  const credit = CREDIT_TYPES.find((c) => c.id === card.artCreditType) ?? CREDIT_TYPES[0]

  return (
    <div
      ref={ref}
      className={`mtg-card mtg-style-${card.frameStyle}`}
      style={{ ...frameVars(card.colors, card.typeLine), ...fonts }}
    >
      <div className="mtg-frame">
        <div className="mtg-bar mtg-name-bar">
          <FitLine className="mtg-name" text={card.name || 'Sem nome'} max={18} min={10} fontsVersion={fontKey} />
          {cost.length > 0 && (
            <div className="mtg-cost">
              {cost.map((t, i) => (
                <ManaSymbol key={i} symbol={t} cost />
              ))}
            </div>
          )}
        </div>

        <ArtBox
          art={card.art}
          interactive={interactive}
          onChange={onArtChange}
          onRequestUpload={onArtRequest}
          onDropFile={onArtFile}
        />

        <div className="mtg-bar mtg-type-bar">
          <FitLine className="mtg-type" text={formatType(card.typeLine) || ' '} max={14.5} min={9} fontsVersion={fontKey} />
          <RarityGem rarity={card.rarity} />
        </div>

        <RulesBox card={card} hasPT={hasPT} fontsVersion={`${fontKey}|${card.frameStyle}`} />

        {hasPT && (
          <div className="mtg-pt">
            {card.power.trim() || '0'}/{card.toughness.trim() || '0'}
          </div>
        )}
      </div>

      <div className="mtg-footer">
        {card.artist.trim() && (
          <span className="mtg-credit">
            {credit.prefix} {card.artist.trim()}
          </span>
        )}
      </div>
    </div>
  )
})

export default CardPreview
