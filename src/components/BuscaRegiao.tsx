import { useState } from 'react'
import type { Pais } from '../types'

const simples = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface Props { pais: Pais; compacta: boolean; aoEscolher: (sigla: string) => void }

/** No celular (compacta), vira um botão de lupa que abre o campo por cima da linha do seletor. */
export default function BuscaRegiao({ pais, compacta, aoEscolher }: Props) {
  const { singular, artigo } = pais.divisao
  const [expandida, setExpandida] = useState(false)
  const [texto, setTexto] = useState('')
  const [aberto, setAberto] = useState(false)
  const [indice, setIndice] = useState(0)
  const q = simples(texto.trim())
  const lista = q
    ? pais.regioes.filter((e) => simples(e.nome).includes(q) || e.sigla.toLowerCase() === q)
        .sort((a, b) => Number(b.sigla.toLowerCase() === q) - Number(a.sigla.toLowerCase() === q))
        .slice(0, 6)
    : []
  const visivel = aberto && q.length > 0

  function escolher(sigla: string) {
    setTexto('')
    setAberto(false)
    setExpandida(false)
    aoEscolher(sigla)
  }

  if (compacta && !expandida) {
    return (
      <button type="button" className="busca-botao" aria-label={`Buscar ${singular}`} onClick={() => setExpandida(true)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
    )
  }

  return (
    <div className={`busca${compacta ? ' busca--aberta' : ''}`}>
      <input
        autoFocus={compacta}
        type="search"
        role="combobox"
        aria-label={`Buscar ${singular}`}
        aria-expanded={visivel}
        aria-controls="sugestoes"
        aria-autocomplete="list"
        aria-activedescendant={visivel && lista[indice] ? `op-${lista[indice].sigla}` : undefined}
        placeholder={`Buscar ${singular} ou sigla`}
        autoComplete="off"
        value={texto}
        onChange={(e) => { setTexto(e.target.value); setIndice(0); setAberto(true) }}
        onBlur={() => { setAberto(false); if (compacta) setExpandida(false) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setIndice((i) => Math.min(i + 1, lista.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setIndice((i) => Math.max(i - 1, 0)) }
          else if (e.key === 'Enter' && lista[indice]) { e.preventDefault(); escolher(lista[indice].sigla) }
          else if (e.key === 'Escape') { setAberto(false); setExpandida(false) }
        }}
      />
      {visivel && (
        <ul id="sugestoes" role="listbox">
          {lista.map((e, i) => (
            <li
              key={e.sigla}
              id={`op-${e.sigla}`}
              role="option"
              aria-selected={i === indice}
              onPointerDown={(ev) => ev.preventDefault()}
              onClick={() => escolher(e.sigla)}
            >
              {e.nome} <small>{e.sigla}</small>
            </li>
          ))}
          {!lista.length && <li className="vazio">{artigo === 'uma' ? `Nenhuma ${singular} encontrada` : `Nenhum ${singular} encontrado`}</li>}
        </ul>
      )}
    </div>
  )
}
