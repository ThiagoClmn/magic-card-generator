import { useEffect, useRef, useState } from 'react'
import { BODY_FONTS, CUSTOM_FONT_FAMILY, SYMBOL_SLOTS, TITLE_FONTS } from '../lib/settings'
import { readFontFile, readSymbolFile } from '../lib/files'
import ManaSymbol from './ManaSymbol'

function FontPicker({ role, label, options, settings, onChange, onError, sample }) {
  const inputRef = useRef(null)
  const custom = settings.customFonts[role]
  const key = role === 'title' ? 'titleFont' : 'bodyFont'
  const current = settings[key]

  const upload = async (file) => {
    try {
      const font = await readFontFile(file)
      onChange({ customFonts: { ...settings.customFonts, [role]: font }, [key]: 'custom' })
    } catch (err) {
      onError(err.message)
    }
  }

  const removeCustom = () => {
    onChange({
      customFonts: { ...settings.customFonts, [role]: null },
      ...(current === 'custom' ? { [key]: options[0].id } : {}),
    })
  }

  return (
    <div className="settings-block">
      <h3>{label}</h3>
      <div className="font-list">
        {options.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`font-option${current === f.id ? ' is-on' : ''}`}
            aria-pressed={current === f.id}
            onClick={() => onChange({ [key]: f.id })}
          >
            <span className="font-sample" style={{ fontFamily: `${f.family}, serif`, fontWeight: f.weight }}>
              {sample}
            </span>
            <span className="font-name">{f.label}</span>
          </button>
        ))}
        {custom && (
          <button
            type="button"
            className={`font-option${current === 'custom' ? ' is-on' : ''}`}
            aria-pressed={current === 'custom'}
            onClick={() => onChange({ [key]: 'custom' })}
          >
            <span className="font-sample" style={{ fontFamily: `'${CUSTOM_FONT_FAMILY[role]}', serif` }}>
              {sample}
            </span>
            <span className="font-name">Sua fonte: {custom.name}</span>
          </button>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn btn-sm" onClick={() => inputRef.current?.click()}>
          {custom ? 'Trocar minha fonte' : 'Enviar minha fonte'}
        </button>
        {custom && (
          <button type="button" className="link-btn danger" onClick={removeCustom}>
            Remover minha fonte
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) upload(file)
            e.target.value = ''
          }}
        />
      </div>
    </div>
  )
}

function SymbolSlot({ slot, image, onUpload, onRemove }) {
  const inputRef = useRef(null)
  return (
    <div className={`symbol-slot${image ? ' has-image' : ''}`}>
      <button type="button" className="symbol-slot-btn" onClick={() => inputRef.current?.click()} title={`Enviar imagem para {${slot}}`}>
        <span className="symbol-slot-preview">
          <ManaSymbol symbol={slot} />
        </span>
        <code>{`{${slot}}`}</code>
      </button>
      {image && (
        <button type="button" className="symbol-slot-remove" onClick={onRemove} title="Voltar ao símbolo padrão" aria-label={`Remover imagem de {${slot}}`}>
          ×
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/svg+xml,image/webp,image/jpeg"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onUpload(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}

export default function SettingsDialog({ open, settings, onChange, onClose, onError }) {
  const [tab, setTab] = useState('fonts')

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const setSymbol = async (slot, file) => {
    try {
      const dataUrl = await readSymbolFile(file)
      onChange({ symbols: { ...settings.symbols, [slot]: dataUrl } })
    } catch (err) {
      onError(err.message)
    }
  }

  const removeSymbol = (slot) => {
    const next = { ...settings.symbols }
    delete next[slot]
    onChange({ symbols: next })
  }

  const customCount = Object.keys(settings.symbols).length

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <header className="modal-header">
          <div>
            <h2 id="settings-title">Fontes e símbolos</h2>
            <p>Valem para todas as cartas e ficam salvos neste navegador.</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="segmented modal-tabs">
          <button type="button" className={tab === 'fonts' ? 'is-on' : ''} onClick={() => setTab('fonts')}>
            Fontes
          </button>
          <button type="button" className={tab === 'symbols' ? 'is-on' : ''} onClick={() => setTab('symbols')}>
            Símbolos de mana{customCount > 0 ? ` (${customCount})` : ''}
          </button>
        </div>

        <div className="modal-body">
          {tab === 'fonts' ? (
            <>
              <FontPicker
                role="title"
                label="Nome, tipo e P/R"
                options={TITLE_FONTS}
                settings={settings}
                onChange={onChange}
                onError={onError}
                sample="Dragão das Brasas"
              />
              <FontPicker
                role="body"
                label="Texto de regras e ambientação"
                options={BODY_FONTS}
                settings={settings}
                onChange={onChange}
                onError={onError}
                sample="Voar, vigilância"
              />
              <p className="field-hint">
                Aceita .ttf, .otf, .woff e .woff2 (até 4 MB). A fonte enviada fica salva no navegador, aparece no PNG e vai junto no
                backup em JSON. Use apenas fontes que você tem direito de usar.
              </p>
            </>
          ) : (
            <div className="settings-block">
              <p className="field-hint symbols-intro">
                Clique num símbolo para trocar pela sua imagem (PNG ou SVG, de preferência quadrada e com fundo transparente). Você
                continua digitando as letras, como {'{R}'} ou 2RR, e a imagem aparece no custo e no texto da carta.
              </p>
              <div className="symbol-grid">
                {SYMBOL_SLOTS.map((slot) => (
                  <SymbolSlot
                    key={slot}
                    slot={slot}
                    image={settings.symbols[slot]}
                    onUpload={(file) => setSymbol(slot, file)}
                    onRemove={() => removeSymbol(slot)}
                  />
                ))}
              </div>
              {customCount > 0 && (
                <button type="button" className="link-btn danger" onClick={() => onChange({ symbols: {} })}>
                  Voltar todos ao padrão
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
