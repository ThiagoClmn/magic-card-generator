import { useLayoutEffect, useRef, useState } from 'react'
import { CARD_H, CARD_W } from '../lib/cards'

/** Escala a carta para caber na largura disponível sem mudar o tamanho real dela (o PNG sai sempre igual). */
export default function CardStage({ children, maxScale = 1.2 }) {
  const ref = useRef(null)
  const [width, setWidth] = useState(CARD_W)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const scale = Math.min(maxScale, width / CARD_W)
  return (
    <div ref={ref} className="card-stage" style={{ height: CARD_H * scale }}>
      <div
        style={{
          width: CARD_W,
          height: CARD_H,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          marginLeft: Math.max(0, (width - CARD_W * scale) / 2),
        }}
      >
        {children}
      </div>
    </div>
  )
}
