import { useState } from 'react'
import { ESTADOS } from '../estados'

const simples = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export default function BuscaEstado({ aoEscolher }: { aoEscolher: (uf: string) => void }) {
  const [texto, setTexto] = useState('')
  const [aberto, setAberto] = useState(false)
  const [indice, setIndice] = useState(0)
  const q = simples(texto.trim())
  const lista = q
    ? ESTADOS.filter((e) => simples(e.nome).includes(q) || e.uf.toLowerCase() === q)
        .sort((a, b) => Number(b.uf.toLowerCase() === q) - Number(a.uf.toLowerCase() === q))
        .slice(0, 6)
    : []
  const visivel = aberto && q.length > 0

  function escolher(uf: string) {
    setTexto('')
    setAberto(false)
    aoEscolher(uf)
  }

  return (
    <div className="busca">
      <input
        type="search"
        role="combobox"
        aria-label="Buscar estado"
        aria-expanded={visivel}
        aria-controls="sugestoes"
        aria-autocomplete="list"
        aria-activedescendant={visivel && lista[indice] ? `op-${lista[indice].uf}` : undefined}
        placeholder="Buscar estado ou sigla"
        autoComplete="off"
        value={texto}
        onChange={(e) => { setTexto(e.target.value); setIndice(0); setAberto(true) }}
        onBlur={() => setAberto(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setIndice((i) => Math.min(i + 1, lista.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setIndice((i) => Math.max(i - 1, 0)) }
          else if (e.key === 'Enter' && lista[indice]) { e.preventDefault(); escolher(lista[indice].uf) }
          else if (e.key === 'Escape') setAberto(false)
        }}
      />
      {visivel && (
        <ul id="sugestoes" role="listbox">
          {lista.map((e, i) => (
            <li
              key={e.uf}
              id={`op-${e.uf}`}
              role="option"
              aria-selected={i === indice}
              onPointerDown={(ev) => ev.preventDefault()}
              onClick={() => escolher(e.uf)}
            >
              {e.nome} <small>{e.uf}</small>
            </li>
          ))}
          {!lista.length && <li className="vazio">Nenhum estado encontrado</li>}
        </ul>
      )}
    </div>
  )
}
