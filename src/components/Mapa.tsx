import { useRef, type CSSProperties, type PointerEvent } from 'react'
import { ALTURA, LARGURA, type Forma } from '../useMalha'
import type { Pais, Tema } from '../types'

interface Props {
  pais: Pais
  formas: Forma[]
  tema: Tema
  ativo: string | null
  animar: boolean
  aoPairar: (sigla: string | null, x: number, y: number) => void
  aoEscolher: (sigla: string, x: number, y: number) => void
}

export default function Mapa({ pais, formas, tema, ativo, animar, aoPairar, aoEscolher }: Props) {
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

  const nome = Object.fromEntries(pais.regioes.map((r) => [r.sigla, r.nome]))
  const cor = (sigla: string) => tema.categorias[tema.regioes[sigla].categoria].cor
  // Ordem alfabética para o Tab; enclaves (ex.: DF) vão por último para não ficarem cobertos.
  const ordem = [...formas].sort(
    (a, b) => Number(a.enclave) - Number(b.enclave) || nome[a.sigla].localeCompare(nome[b.sigla], 'pt-BR'),
  )
  const destaque = formas.find((f) => f.sigla === ativo)
  // As peças caem no lugar em onda, de cima para baixo (animação "encaixar" em styles.css).
  const atraso = (f: Forma) => ({ '--atraso': `${Math.round((f.y / ALTURA) * 420)}ms` }) as CSSProperties

  return (
    <div className="palco" ref={palco} onPointerMove={inclinar} onPointerLeave={soltar}>
      <div className="sombra" aria-hidden="true" />
      <div className="maquete">
        <svg viewBox={`-10 -24 ${LARGURA + 20} ${ALTURA + 56}`} role="group" aria-label={`Mapa: ${pais.nome}, ${tema.nome}`}>
          {[18, 12, 6].map((dy) => (
            <g key={dy} className="base" transform={`translate(0 ${dy})`} aria-hidden="true">
              {formas.map((f) => <path key={f.sigla} d={f.d} />)}
            </g>
          ))}
          <g>
            {ordem.map((f) => (
              <path
                key={f.sigla}
                className="estado"
                d={f.d}
                style={{ ...atraso(f), fill: cor(f.sigla) }}
                tabIndex={0}
                role="button"
                data-sigla={f.sigla}
                aria-label={`${nome[f.sigla]}, ${f.sigla}: ${tema.regioes[f.sigla].titulo}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && aoPairar(f.sigla, e.clientX, e.clientY)}
                onPointerMove={(e) => e.pointerType === 'mouse' && aoPairar(f.sigla, e.clientX, e.clientY)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && aoPairar(null, 0, 0)}
                onClick={(e) => aoEscolher(f.sigla, e.clientX, e.clientY)}
                onFocus={(e) => {
                  if (!e.currentTarget.matches(':focus-visible')) return
                  const r = e.currentTarget.getBoundingClientRect()
                  aoPairar(f.sigla, r.right, r.top)
                }}
                onBlur={() => aoPairar(null, 0, 0)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return
                  e.preventDefault()
                  const r = e.currentTarget.getBoundingClientRect()
                  aoEscolher(f.sigla, r.right, r.top)
                }}
              />
            ))}
          </g>
          {destaque && (
            <g className="destaque" aria-hidden="true">
              <path d={destaque.d} style={{ fill: cor(destaque.sigla) }} />
            </g>
          )}
          <g className="siglas" aria-hidden="true">
            {formas.map((f) => (
              <text key={f.sigla} style={atraso(f)} x={f.x} y={f.y - (f.sigla === ativo ? 12 : 0)}>{f.sigla}</text>
            ))}
          </g>
        </svg>
      </div>
    </div>
  )
}
