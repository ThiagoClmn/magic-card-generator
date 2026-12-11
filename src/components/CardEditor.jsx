import { useRef } from 'react'
import { COLOR_NAMES, COLOR_ORDER, colorsFromCost, parseManaCost } from '../lib/mana'
import { CREDIT_TYPES, FRAME_STYLES, RARITIES } from '../lib/cards'
import ManaSymbol from './ManaSymbol'

const TYPE_SUGGESTIONS = [
  'Criatura — ',
  'Criatura Lendária — ',
  'Artefato',
  'Criatura Artefato — ',
  'Artefato — Equipamento',
  'Encantamento',
  'Encantamento — Aura',
  'Feitiço',
  'Mágica Instantânea',
  'Terreno',
  'Terreno Básico — ',
  'Planeswalker Lendário — ',
]

const COST_BUTTONS = ['W', 'U', 'B', 'R', 'G', 'C', 'X', '1', '2', '3']
const TEXT_BUTTONS = ['T', 'W', 'U', 'B', 'R', 'G', 'C', 'X', '1', '2']

function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

function Section({ title, children }) {
  return (
    <fieldset className="section">
      <legend>{title}</legend>
      {children}
    </fieldset>
  )
}

export default function CardEditor({ card, onChange, onArtChange, onPickArt, onRemoveArt }) {
  const rulesRef = useRef(null)
  const costTokens = parseManaCost(card.manaCost)
  const costColors = colorsFromCost(costTokens)

  const toggleColor = (c) => {
    const next = card.colors.includes(c) ? card.colors.filter((x) => x !== c) : [...card.colors, c]
    onChange({ colors: COLOR_ORDER.filter((x) => next.includes(x)) })
  }

  const insertIntoRules = (snippet) => {
    const ta = rulesRef.current
    const text = card.rulesText
    const start = ta ? ta.selectionStart : text.length
    const end = ta ? ta.selectionEnd : text.length
    onChange({ rulesText: text.slice(0, start) + snippet + text.slice(end) })
    requestAnimationFrame(() => {
      if (!ta) return
      ta.focus()
      ta.selectionStart = ta.selectionEnd = start + snippet.length
    })
  }

  return (
    <div className="editor">
      <Section title="Moldura">
        <div className="frame-picker">
          {FRAME_STYLES.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`frame-option frame-option-${f.id}${card.frameStyle === f.id ? ' is-on' : ''}`}
              aria-pressed={card.frameStyle === f.id}
              onClick={() => onChange({ frameStyle: f.id })}
            >
              <span className="frame-mini" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              {f.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Nome e cores">
        <Field label="Nome da carta">
          <input
            type="text"
            value={card.name}
            maxLength={120}
            placeholder="Ex.: Dragão das Brasas"
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </Field>

        <div className="field">
          <span className="field-label">Cores</span>
          <div className="color-picker">
            {COLOR_ORDER.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-toggle${card.colors.includes(c) ? ' is-on' : ''}`}
                aria-pressed={card.colors.includes(c)}
                onClick={() => toggleColor(c)}
              >
                <ManaSymbol symbol={c} />
                <span>{COLOR_NAMES[c]}</span>
              </button>
            ))}
          </div>
          <span className="field-hint">
            {card.colors.length === 0
              ? 'Nenhuma cor: moldura incolor (ou de terreno, se o tipo for Terreno).'
              : card.colors.length >= 3
                ? '3 ou mais cores: moldura dourada.'
                : 'Duas cores ficam com a moldura dividida.'}
          </span>
        </div>
      </Section>

      <Section title="Custo de mana">
        <Field label="Custo" hint="Digite {2}{R}{R} ou só 2RR. Híbridos: {W/U}. Os botões adicionam símbolos.">
          <div className="input-with-preview">
            <input
              type="text"
              value={card.manaCost}
              maxLength={80}
              placeholder="{3}{R}{R}"
              onChange={(e) => onChange({ manaCost: e.target.value })}
            />
            <span className="cost-preview">
              {costTokens.map((t, i) => (
                <ManaSymbol key={i} symbol={t} cost />
              ))}
            </span>
          </div>
        </Field>
        <div className="symbol-row">
          {COST_BUTTONS.map((s) => (
            <button
              key={s}
              type="button"
              className="symbol-btn"
              title={`Adicionar {${s}}`}
              onClick={() => onChange({ manaCost: `${card.manaCost}{${s}}` })}
            >
              <ManaSymbol symbol={s} />
            </button>
          ))}
          <button type="button" className="link-btn" onClick={() => onChange({ manaCost: '' })}>
            Limpar
          </button>
          {costColors.length > 0 && costColors.join() !== card.colors.join() && (
            <button type="button" className="link-btn" onClick={() => onChange({ colors: costColors })}>
              Usar cores do custo
            </button>
          )}
        </div>
      </Section>

      <Section title="Tipo e raridade">
        <Field label="Linha de tipo" hint='Use " - " que vira travessão (—) na carta.'>
          <input
            type="text"
            list="type-suggestions"
            value={card.typeLine}
            maxLength={120}
            placeholder="Criatura — Dragão"
            onChange={(e) => onChange({ typeLine: e.target.value })}
          />
          <datalist id="type-suggestions">
            {TYPE_SUGGESTIONS.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
        <div className="field">
          <span className="field-label">Raridade</span>
          <div className="segmented">
            {RARITIES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={card.rarity === r.id ? 'is-on' : ''}
                aria-pressed={card.rarity === r.id}
                onClick={() => onChange({ rarity: r.id })}
              >
                <span className={`mtg-gem mtg-gem-${r.id} gem-sm`} />
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Texto">
        <Field label="Texto de regras" hint="Uma habilidade por linha. ~ vira o nome da carta; (texto entre parênteses) fica em itálico.">
          <textarea
            ref={rulesRef}
            rows={5}
            value={card.rulesText}
            placeholder={'Voar\n{T}: Adicione {R}.'}
            onChange={(e) => onChange({ rulesText: e.target.value })}
          />
        </Field>
        <div className="symbol-row">
          {TEXT_BUTTONS.map((s) => (
            <button key={s} type="button" className="symbol-btn" title={`Inserir {${s}}`} onClick={() => insertIntoRules(`{${s}}`)}>
              <ManaSymbol symbol={s} />
            </button>
          ))}
          <button type="button" className="symbol-btn text-symbol" title="Inserir o nome da carta (~)" onClick={() => insertIntoRules('~')}>
            ~
          </button>
        </div>
        <Field label="Texto de ambientação">
          <textarea
            rows={2}
            value={card.flavorText}
            maxLength={600}
            placeholder="Uma frase que conta a história da carta."
            onChange={(e) => onChange({ flavorText: e.target.value })}
          />
        </Field>
        <div className="row">
          <Field label="Poder" className="field-small">
            <input type="text" value={card.power} maxLength={6} placeholder="—" onChange={(e) => onChange({ power: e.target.value })} />
          </Field>
          <span className="pt-slash">/</span>
          <Field label="Resistência" className="field-small">
            <input
              type="text"
              value={card.toughness}
              maxLength={6}
              placeholder="—"
              onChange={(e) => onChange({ toughness: e.target.value })}
            />
          </Field>
          <span className="field-hint pt-hint">Deixe em branco se não for criatura.</span>
        </div>
      </Section>

      <Section title="Arte">
        <div className="art-controls">
          <div className="art-thumb" onClick={onPickArt} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onPickArt()}>
            {card.art.src ? <img src={card.art.src} alt="Arte atual" /> : <span>Sem imagem</span>}
          </div>
          <div className="art-actions">
            <button type="button" className="btn" onClick={onPickArt}>
              {card.art.src ? 'Trocar imagem' : 'Escolher imagem'}
            </button>
            {card.art.src && (
              <button type="button" className="link-btn danger" onClick={onRemoveArt}>
                Remover
              </button>
            )}
            <p className="field-hint">Também dá para arrastar um arquivo na carta ou colar (Ctrl+V).</p>
          </div>
        </div>
        {card.art.src && (
          <>
            <Field label={`Zoom: ${Math.round(card.art.zoom * 100)}%`}>
              <input
                type="range"
                min="1"
                max="3"
                step="0.01"
                value={card.art.zoom}
                onChange={(e) => onArtChange({ zoom: Number(e.target.value) })}
              />
            </Field>
            <div className="row">
              <span className="field-hint">Arraste a imagem na carta para enquadrar.</span>
              <button type="button" className="link-btn" onClick={() => onArtChange({ zoom: 1, posX: 50, posY: 50 })}>
                Centralizar
              </button>
            </div>
          </>
        )}
        <div className="field">
          <span className="field-label">Crédito da imagem</span>
          <div className="credit-row">
            <div className="segmented">
              {CREDIT_TYPES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={card.artCreditType === c.id ? 'is-on' : ''}
                  aria-pressed={card.artCreditType === c.id}
                  onClick={() => onChange({ artCreditType: c.id })}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={card.artist}
              maxLength={80}
              placeholder={card.artCreditType === 'photo' ? 'Quem tirou a foto' : 'Nome do artista'}
              onChange={(e) => onChange({ artist: e.target.value })}
            />
          </div>
          <span className="field-hint">Opcional. Aparece no rodapé da carta.</span>
        </div>
      </Section>
    </div>
  )
}
