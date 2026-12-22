import { useEffect, useState } from 'react'

export function useMidia(consulta: string) {
  const [vale, setVale] = useState(() => matchMedia(consulta).matches)
  useEffect(() => {
    const m = matchMedia(consulta)
    const ouvir = () => setVale(m.matches)
    ouvir()
    m.addEventListener('change', ouvir)
    return () => m.removeEventListener('change', ouvir)
  }, [consulta])
  return vale
}
