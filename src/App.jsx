import { useCallback, useEffect, useRef, useState } from 'react'
import CardEditor from './components/CardEditor'
import CardPreview from './components/CardPreview'
import CardStage from './components/CardStage'
import Gallery from './components/Gallery'
import SettingsDialog from './components/SettingsDialog'
import { SettingsContext } from './lib/SettingsContext'
import { createDefaultSettings, customFontCss, normalizeSettings } from './lib/settings'
import { createEmptyArt, createEmptyCard, createSampleCard, normalizeCard, sameContent, uid } from './lib/cards'
import { downloadCardPng, downloadCollectionJson, parseCollectionJson, readImageFile } from './lib/files'
import { deleteCard, listCards, loadDraft, loadSettings, putCard, putCards, saveDraft, saveSettings } from './lib/storage'
import './App.css'

export default function App() {
  const [card, setCard] = useState(null)
  const [collection, setCollection] = useState([])
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState(createDefaultSettings)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const previewRef = useRef(null)
  const artInputRef = useRef(null)
  const toastTimer = useRef(null)

  const notify = useCallback((message, kind = 'ok') => {
    clearTimeout(toastTimer.current)
    setToast({ message, kind })
    toastTimer.current = setTimeout(() => setToast(null), 2800)
  }, [])

  // Carrega rascunho e coleção salvos no navegador.
  useEffect(() => {
    let alive = true
    Promise.all([loadDraft(), listCards(), loadSettings()])
      .then(([draft, cards, savedSettings]) => {
        if (!alive) return
        setSettings(normalizeSettings(savedSettings))
        setCollection(cards.map(normalizeCard).filter(Boolean))
        setCard(normalizeCard(draft) ?? createSampleCard())
      })
      .catch(() => {
        if (!alive) return
        setCard(createSampleCard())
        notify('Este navegador não permite salvar dados: as cartas não ficarão guardadas.', 'error')
      })
    return () => {
      alive = false
    }
  }, [notify])

  // Salva o rascunho automaticamente.
  useEffect(() => {
    if (!card) return undefined
    const t = setTimeout(() => saveDraft(card).catch(() => {}), 400)
    return () => clearTimeout(t)
  }, [card])

  const updateSettings = useCallback(
    (patch) =>
      setSettings((prev) => {
        const next = { ...prev, ...patch }
        saveSettings(next).catch(() => notify('Não foi possível salvar as preferências.', 'error'))
        return next
      }),
    [notify],
  )

  const saved = card ? collection.find((c) => c.id === card.id) : null
  const dirty = card ? (saved ? !sameContent(card, saved) : !sameContent(card, createEmptyCard())) : false

  const update = useCallback((patch) => setCard((c) => ({ ...c, ...patch })), [])
  const updateArt = useCallback((patch) => setCard((c) => ({ ...c, art: { ...c.art, ...patch } })), [])

  const handleArtFile = useCallback(
    async (file) => {
      try {
        const src = await readImageFile(file)
        setCard((c) => ({ ...c, art: { ...createEmptyArt(), src } }))
      } catch (err) {
        notify(err.message, 'error')
      }
    },
    [notify],
  )

  // Colar imagem com Ctrl+V (fora de campos de texto).
  useEffect(() => {
    const onPaste = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'))
      if (file) {
        e.preventDefault()
        handleArtFile(file)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleArtFile])

  const confirmDiscard = () => !dirty || window.confirm('Você tem alterações não salvas nesta carta. Descartar?')

  const handleSave = async () => {
    const now = Date.now()
    const toSave = { ...card, id: card.id ?? uid(), createdAt: card.createdAt ?? now, updatedAt: now }
    try {
      await putCard(toSave)
      setCard(toSave)
      setCollection((prev) => [toSave, ...prev.filter((c) => c.id !== toSave.id)])
      notify(saved ? 'Alterações salvas.' : 'Carta salva na coleção.')
    } catch {
      notify('Não foi possível salvar. O armazenamento do navegador pode estar cheio.', 'error')
    }
  }

  const handleNew = () => {
    if (!confirmDiscard()) return
    setCard(createEmptyCard())
  }

  const handleEdit = (c) => {
    if (c.id === card.id || !confirmDiscard()) return
    setCard(c)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDuplicate = (c) => {
    if (!confirmDiscard()) return
    setCard({ ...c, id: null, createdAt: null, updatedAt: null, name: c.name ? `${c.name} (cópia)` : '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    notify('Cópia aberta no editor. Salve para guardá-la.')
  }

  const handleDelete = async (c) => {
    if (!window.confirm(`Excluir "${c.name || 'Sem nome'}" da coleção?`)) return
    try {
      await deleteCard(c.id)
      setCollection((prev) => prev.filter((x) => x.id !== c.id))
      if (card.id === c.id) setCard((cur) => ({ ...cur, id: null, createdAt: null }))
      notify('Carta excluída.')
    } catch {
      notify('Não foi possível excluir a carta.', 'error')
    }
  }

  const handleDownload = async (node, name) => {
    if (busy) return
    setBusy(true)
    try {
      await downloadCardPng(node, name)
      notify('PNG gerado.')
    } catch {
      notify('Não foi possível gerar o PNG.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleExport = () => {
    if (collection.length === 0) return
    downloadCollectionJson(collection, settings)
    notify(`${collection.length} carta(s) exportada(s).`)
  }

  const handleImport = async (file) => {
    try {
      const { cards, settings: imported } = parseCollectionJson(await file.text())
      if (cards.length > 0) {
        await putCards(cards)
        setCollection((await listCards()).map(normalizeCard).filter(Boolean))
      }
      let appliedSettings = false
      if (imported && window.confirm('Este arquivo também traz fontes e símbolos. Substituir os seus atuais por eles?')) {
        setSettings(imported)
        await saveSettings(imported)
        appliedSettings = true
      }
      notify(`${cards.length} carta(s) importada(s)${appliedSettings ? ', com fontes e símbolos' : ''}.`)
    } catch (err) {
      notify(err.message || 'Não foi possível importar o arquivo.', 'error')
    }
  }

  if (!card) return <div className="loading">Carregando…</div>

  return (
    <SettingsContext.Provider value={settings}>
    <div className="app">
      <style>{customFontCss(settings)}</style>
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <h1>MTG Card Generator</h1>
            <p>Monte suas próprias cartas: cores, custo, tipo, texto e arte.</p>
          </div>
        </div>
        <button type="button" className="btn" onClick={() => setSettingsOpen(true)}>
          Fontes e símbolos
        </button>
      </header>

      <main className="workspace">
        <section className="panel editor-panel">
          <CardEditor
            card={card}
            onChange={update}
            onArtChange={updateArt}
            onPickArt={() => artInputRef.current?.click()}
            onRemoveArt={() => updateArt(createEmptyArt())}
          />
        </section>

        <section className="preview-panel">
          <div className="preview-sticky">
            <CardStage>
              <CardPreview
                ref={previewRef}
                card={card}
                interactive
                onArtChange={updateArt}
                onArtRequest={() => artInputRef.current?.click()}
                onArtFile={handleArtFile}
              />
            </CardStage>

            <div className="preview-actions">
              <button type="button" className="btn" onClick={handleNew}>
                Nova carta
              </button>
              <button type="button" className="btn primary" onClick={handleSave} disabled={saved && !dirty}>
                {saved ? 'Salvar alterações' : 'Salvar na coleção'}
              </button>
              <button type="button" className="btn" onClick={() => handleDownload(previewRef.current, card.name)} disabled={busy}>
                {busy ? 'Gerando…' : 'Baixar PNG'}
              </button>
            </div>
            <p className={`save-status${dirty ? ' is-dirty' : ''}`}>
              {saved ? (dirty ? 'Alterações não salvas' : 'Salva na coleção') : 'Ainda não salva na coleção'}
            </p>
          </div>
        </section>
      </main>

      <Gallery
        cards={collection}
        currentId={card.id}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onDownload={handleDownload}
        onExport={handleExport}
        onImport={handleImport}
      />

      <footer className="app-footer">
        Projeto de fã, sem vínculo oficial. Magic: The Gathering é marca registrada da Wizards of the Coast.
      </footer>

      <input
        ref={artInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleArtFile(file)
          e.target.value = ''
        }}
      />

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        onChange={updateSettings}
        onClose={() => setSettingsOpen(false)}
        onError={(msg) => notify(msg, 'error')}
      />

      {toast && (
        <div className={`toast toast-${toast.kind}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
    </SettingsContext.Provider>
  )
}
