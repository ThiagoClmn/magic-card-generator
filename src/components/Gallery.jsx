import { useRef } from 'react'
import { CARD_H, CARD_W } from '../lib/cards'
import CardPreview from './CardPreview'

const THUMB_SCALE = 0.5

function GalleryItem({ card, isCurrent, onEdit, onDuplicate, onDelete, onDownload }) {
  const cardRef = useRef(null)
  return (
    <li className={`gallery-item${isCurrent ? ' is-current' : ''}`}>
      <button
        type="button"
        className="gallery-thumb"
        style={{ width: CARD_W * THUMB_SCALE, height: CARD_H * THUMB_SCALE }}
        onClick={() => onEdit(card)}
        title="Editar esta carta"
      >
        <div style={{ transform: `scale(${THUMB_SCALE})`, transformOrigin: 'top left', width: CARD_W, height: CARD_H }}>
          <CardPreview ref={cardRef} card={card} />
        </div>
      </button>
      <div className="gallery-actions">
        <button type="button" onClick={() => onEdit(card)}>
          Editar
        </button>
        <button type="button" onClick={() => onDuplicate(card)}>
          Duplicar
        </button>
        <button type="button" onClick={() => onDownload(cardRef.current, card.name)}>
          PNG
        </button>
        <button type="button" className="danger" onClick={() => onDelete(card)}>
          Excluir
        </button>
      </div>
    </li>
  )
}

export default function Gallery({ cards, currentId, onEdit, onDuplicate, onDelete, onDownload, onExport, onImport }) {
  const importRef = useRef(null)

  return (
    <section className="gallery panel">
      <header className="gallery-header">
        <h2>
          Minha coleção <span className="count">{cards.length}</span>
        </h2>
        <div className="gallery-tools">
          <button type="button" className="btn" onClick={onExport} disabled={cards.length === 0}>
            Exportar JSON
          </button>
          <button type="button" className="btn" onClick={() => importRef.current?.click()}>
            Importar JSON
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onImport(file)
              e.target.value = ''
            }}
          />
        </div>
      </header>

      {cards.length === 0 ? (
        <p className="gallery-empty">
          Nenhuma carta salva ainda. Monte uma carta e clique em <strong>Salvar na coleção</strong>: ela fica guardada neste navegador.
        </p>
      ) : (
        <ul className="gallery-grid">
          {cards.map((c) => (
            <GalleryItem
              key={c.id}
              card={c}
              isCurrent={c.id === currentId}
              onEdit={onEdit}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
              onDownload={onDownload}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
