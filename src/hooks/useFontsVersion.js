import { useEffect, useState } from 'react'

/** Muda de valor sempre que fontes terminam de carregar, para recalcular o ajuste de texto. */
export function useFontsVersion() {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const fonts = typeof document !== 'undefined' ? document.fonts : null
    if (!fonts) return undefined
    let alive = true
    const bump = () => alive && setVersion((v) => v + 1)
    fonts.addEventListener('loadingdone', bump)
    fonts.ready.then(bump)
    return () => {
      alive = false
      fonts.removeEventListener('loadingdone', bump)
    }
  }, [])
  return version
}
