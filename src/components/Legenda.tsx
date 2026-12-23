import type { Tema } from '../types'

export default function Legenda({ tema }: { tema: Tema }) {
  const usadas = new Set(Object.values(tema.regioes).map((d) => d.categoria))
  return (
    <ul className="legenda" aria-label="Legenda de cores">
      {Object.entries(tema.categorias)
        .filter(([id]) => usadas.has(id))
        .map(([id, c]) => (
          <li key={id}><i style={{ background: c.cor }} />{c.rotulo}</li>
        ))}
    </ul>
  )
}
