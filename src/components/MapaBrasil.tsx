import { useRef, type PointerEvent } from 'react'
import { porUf } from '../estados'
import { ALTURA, LARGURA, type Forma } from '../useMalha'
import type { Tema } from '../types'

interface Props {
  formas: Forma[]
  tema: Tema
  ativo: string | null
  animar: boolean
  aoPairar: (uf: string | null, x: number, y: number) => void
  aoEscolher: (uf: string, x: number, y: number) => void
}

export default function MapaBrasil({ formas, tema, ativo, animar, aoPairar, aoEscolher }: Props) {
  const palco = useRef<HTMLDivElement>(null)

  // Variáveis CSS direto no DOM: a inclinação não re-renderiza o React.
  function inclinar(e: PointerEvent) {
    const el = palco.current
    if (!el || !animar || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    el.style.setProperty('--tx', String((e.clientX - r.left) / r.width - 0.5))
    el.style.setProperty('--ty', String((e.clientY - r.top) / r.height - 0.5))
  }
  function soltar() {
    palco.current?.style.setProperty('--tx', '0')
    palco.current?.style.setProperty('--ty', '0')
  }

  const cor = (uf: string) => tema.categorias[tema.estados[uf].categoria].cor
  // Ordem alfabética para o Tab; o DF vai por último para não ficar coberto por Goiás.
  const ordem = [...formas].sort(
    (a, b) => Number(a.uf === 'DF') - Number(b.uf === 'DF') || porUf[a.uf].nome.localeCompare(porUf[b.uf].nome, 'pt-BR'),
  )
  const destaque = formas.find((f) => f.uf === ativo)

  return (
    <div className="palco" ref={palco} onPointerMove={inclinar} onPointerLeave={soltar}>
      <div className="sombra" aria-hidden="true" />
      <div className="maquete">
        <svg viewBox={`-10 -24 ${LARGURA + 20} ${ALTURA + 56}`} role="group" aria-label={`Mapa do Brasil: ${tema.nome}`}>
          {[18, 12, 6].map((dy) => (
            <g key={dy} className="base" transform={`translate(0 ${dy})`} aria-hidden="true">
              {formas.map((f) => <path key={f.uf} d={f.d} />)}
            </g>
          ))}
          <g>
            {ordem.map((f) => (
              <path
                key={f.uf}
                className="estado"
                d={f.d}
                style={{ fill: cor(f.uf) }}
                tabIndex={0}
                role="button"
                data-uf={f.uf}
                aria-label={`${porUf[f.uf].nome}, ${f.uf}: ${tema.estados[f.uf].titulo}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && aoPairar(f.uf, e.clientX, e.clientY)}
                onPointerMove={(e) => e.pointerType === 'mouse' && aoPairar(f.uf, e.clientX, e.clientY)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && aoPairar(null, 0, 0)}
                onClick={(e) => aoEscolher(f.uf, e.clientX, e.clientY)}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(':focus-visible')) return
                  const r = e.currentTarget.getBoundingClientRect()
                  aoPairar(f.uf, r.right, r.top)
                }}
                onBlur={() => aoPairar(null, 0, 0)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  e.preventDefault()
                  const r = e.currentTarget.getBoundingClientRect()
                  aoEscolher(f.uf, r.right, r.top)
                }}
              />
            ))}
          </g>
          {destaque && (
            <g className="destaque" aria-hidden="true">
              <path d={destaque.d} style={{ fill: cor(destaque.uf) }} />
            </g>
          )}
          <g className="siglas" aria-hidden="true">
            {formas.map((f) => (
              <text key={f.uf} x={f.x} y={f.y - (f.uf === ativo ? 12 : 0)}>{f.uf}</text>
            ))}
          </g>
        </svg>
      </div>
    </div>
  )
}
