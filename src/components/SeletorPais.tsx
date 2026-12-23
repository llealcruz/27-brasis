import { useEffect, useRef, useState } from 'react'
import type { Pais } from '../types'

export const GUIA = 'https://github.com/llealcruz/27-brasis/blob/main/CONTRIBUTING.md#adicionar-um-pa%C3%ADs'

interface Props { paises: Pais[]; atual: Pais; aoMudar: (p: Pais) => void }

/** Botão com a bandeira do país atual; abre a lista de países (listbox). */
export default function SeletorPais({ paises, atual, aoMudar }: Props) {
  const [aberto, setAberto] = useState(false)
  const [indice, setIndice] = useState(0)
  const raiz = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const lista = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!aberto) return
    lista.current?.focus()
    const fora = (e: PointerEvent) => !raiz.current?.contains(e.target as Node) && setAberto(false)
    addEventListener('pointerdown', fora)
    return () => removeEventListener('pointerdown', fora)
  }, [aberto])

  function abrir() {
    setIndice(Math.max(0, paises.findIndex((p) => p.id === atual.id)))
    setAberto(true)
  }
  function fechar() {
    setAberto(false)
    botao.current?.focus()
  }
  function escolher(p: Pais) {
    fechar()
    if (p.id !== atual.id) aoMudar(p)
  }

  return (
    <div className="pais" ref={raiz}>
      <button
        ref={botao}
        type="button"
        className="pais-botao"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-label={`País: ${atual.nome}. Trocar país`}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrir() }
        }}
      >
        <img src={atual.bandeira} alt="" />
      </button>
      {aberto && (
        <div className="pais-menu">
          <ul
            ref={lista}
            role="listbox"
            tabIndex={-1}
            aria-label="Países"
            aria-activedescendant={`pais-${paises[indice]?.id}`}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIndice((i) => Math.min(i + 1, paises.length - 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setIndice((i) => Math.max(i - 1, 0)) }
              else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(paises[indice]) }
              else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); fechar() }
            }}
          >
            {paises.map((p, i) => (
              <li
                key={p.id}
                id={`pais-${p.id}`}
                role="option"
                aria-selected={p.id === atual.id}
                className={i === indice ? 'ativo' : undefined}
                onPointerEnter={() => setIndice(i)}
                onClick={() => escolher(p)}
              >
                <img src={p.bandeira} alt="" />
                {p.nome}
              </li>
            ))}
          </ul>
          <a className="pais-guia" href={GUIA} target="_blank" rel="noreferrer">+ Adicionar um país</a>
        </div>
      )}
    </div>
  )
}
