import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { calcularRotulos, quadroDe } from '../rotulos'
import type { Forma } from '../useMalha'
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

// Tamanho da sigla na tela, em pixels reais (o mapa encolhe no celular; a letra não).
const SIGLA_PX = 11.5
const SIGLA_MIN = 14

export default function Mapa({ pais, formas, tema, ativo, animar, aoPairar, aoEscolher }: Props) {
  const palco = useRef<HTMLDivElement>(null)
  const [medida, setMedida] = useState({ fs: SIGLA_MIN, folgaX: 0 })
  const { fs } = medida
  // A caixa do mapa tem o formato do país (Argentina alta, Brasil quase quadrado): ocupa a área toda.
  const q = useMemo(() => quadroDe(formas), [formas])

  // Converte o tamanho desejado em unidades do mapa, conforme a largura com que ele aparece.
  useLayoutEffect(() => {
    const el = palco.current
    if (!el) return
    const area = el.parentElement!
    const medir = () => {
      const escala = el.offsetWidth / q.w
      if (!(escala > 0)) return
      // Sobra dos lados (telas largas): as etiquetas podem usar, com uma margem.
      const sobra = Math.max(0, (area.clientWidth - el.offsetWidth) / 2 - 12)
      const fs = Math.round(Math.max(SIGLA_MIN, SIGLA_PX / escala))
      const folgaX = Math.round(Math.min(160, sobra / escala) / 10) * 10
      setMedida((m) => (m.fs === fs && m.folgaX === folgaX ? m : { fs, folgaX }))
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    ro.observe(area)
    return () => ro.disconnect()
  }, [q])
  const rotulos = useMemo(() => calcularRotulos(formas, q, medida.fs, medida.folgaX), [formas, q, medida])

  // Variáveis CSS direto no DOM: a inclinação não re-renderiza o React.
  function inclinarPara(x: number, y: number, forca: number) {
    const el = palco.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const limite = (v: number) => Math.max(-0.75, Math.min(0.75, v * forca))
    el.style.setProperty('--tx', String(limite((x - r.left) / r.width - 0.5)))
    el.style.setProperty('--ty', String(limite((y - r.top) / r.height - 0.5)))
  }
  function soltar() {
    palco.current?.style.setProperty('--tx', '0')
    palco.current?.style.setProperty('--ty', '0')
  }

  // Toque (celular): a maquete afunda para o lado do dedo; arrastando, inclina seguindo o dedo;
  // ao soltar, volta com um quique (classe "soltando"). Arrastar não abre o card.
  const dedo = useRef<{ id: number; x: number; y: number; arrastou: boolean } | null>(null)
  const arrastou = useRef(false)
  function tocar(e: PointerEvent) {
    if (!animar || e.pointerType === 'mouse') return
    dedo.current = { id: e.pointerId, x: e.clientX, y: e.clientY, arrastou: false }
    arrastou.current = false
    palco.current?.classList.remove('soltando')
    inclinarPara(e.clientX, e.clientY, 0.6)
  }
  function mover(e: PointerEvent) {
    if (e.pointerType === 'mouse') {
      palco.current?.classList.remove('soltando')
      return animar && inclinarPara(e.clientX, e.clientY, 1)
    }
    const d = dedo.current
    if (!d || d.id !== e.pointerId) return
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) d.arrastou = true
    inclinarPara(e.clientX, e.clientY, d.arrastou ? 1.5 : 0.6)
  }
  function largar(e: PointerEvent) {
    const d = dedo.current
    if (!d || d.id !== e.pointerId) return
    arrastou.current = d.arrastou
    dedo.current = null
    palco.current?.classList.add('soltando')
    soltar()
  }

  // Onda: ao escolher uma região, as outras sobem e descem a partir dela, como teclas de piano.
  function onda(origem: string) {
    const o = formas.find((f) => f.sigla === origem)
    if (!animar || !o) return
    const centro = Object.fromEntries(formas.map((f) => [f.sigla, f]))
    const longe = Math.hypot(q.w, q.h)
    palco.current?.querySelectorAll<SVGPathElement>('.estado').forEach((el) => {
      const f = centro[el.dataset.sigla!]
      const d = f && Math.hypot(f.x - o.x, f.y - o.y)
      if (!d) return
      el.animate(
        [{ transform: 'translateY(0)' }, { transform: `translateY(${-fs * 0.55}px)` }, { transform: 'translateY(0)' }],
        { duration: 850, delay: (d / longe) * 1300, easing: 'cubic-bezier(.45, 0, .35, 1)' },
      )
    })
    navigator.vibrate?.(12) // "tique" no Android; os outros ignoram
  }
  function escolher(sigla: string, x: number, y: number) {
    onda(sigla)
    aoEscolher(sigla, x, y)
  }

  const nome = Object.fromEntries(pais.regioes.map((r) => [r.sigla, r.nome]))
  const cor = (sigla: string) => tema.categorias[tema.regioes[sigla].categoria].cor
  // Ordem alfabética para o Tab; enclaves (ex.: DF) vão por último para não ficarem cobertos.
  const ordem = [...formas].sort(
    (a, b) => Number(a.enclave) - Number(b.enclave) || nome[a.sigla].localeCompare(nome[b.sigla], 'pt-BR'),
  )
  const destaque = formas.find((f) => f.sigla === ativo)
  // Mouse e toque nas etiquetas e molduras funcionam como na própria região.
  const ponteiro = (sigla: string) => ({
    onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && aoPairar(sigla, e.clientX, e.clientY),
    onPointerMove: (e: PointerEvent) => e.pointerType === 'mouse' && aoPairar(sigla, e.clientX, e.clientY),
    onPointerLeave: (e: PointerEvent) => e.pointerType === 'mouse' && aoPairar(null, 0, 0),
    onClick: (e: { clientX: number; clientY: number }) => {
      if (arrastou.current) { arrastou.current = false; return }
      escolher(sigla, e.clientX, e.clientY)
    },
  })
  // As peças caem no lugar em onda, de cima para baixo (animação "encaixar" em styles.css).
  const atraso = (f: Forma) => ({ '--atraso': `${Math.round(((f.y - q.y) / q.h) * 420)}ms` }) as CSSProperties

  return (
    <div className="palco" ref={palco} style={{ '--asp': q.h / q.w } as CSSProperties} onPointerDown={tocar} onPointerMove={mover} onPointerUp={largar} onPointerCancel={largar}
      onPointerLeave={(e) => e.pointerType === 'mouse' && soltar()}>
      <div className="sombra" aria-hidden="true" />
      <div className="maquete">
        <svg viewBox={`${q.x} ${q.y} ${q.w} ${q.h}`} role="group" aria-label={`Mapa: ${pais.nome}, ${tema.nome}`}>
          {/* Molduras dos arquipélagos: ficam atrás das ilhas e pegam o clique no mar entre elas. */}
          <g className="molduras">
            {[...rotulos.values()].map((r) => r.modo === 'moldura' && (
              <rect
                key={r.sigla}
                className={r.sigla === ativo ? 'ativa' : undefined}
                x={r.caixa[0][0]} y={r.caixa[0][1]}
                width={r.caixa[1][0] - r.caixa[0][0]} height={r.caixa[1][1] - r.caixa[0][1]}
                rx={fs * .9}
                aria-hidden="true"
                {...ponteiro(r.sigla)}
              />
            ))}
          </g>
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
                {...ponteiro(f.sigla)}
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
                  escolher(f.sigla, r.right, r.top)
                }}
              />
            ))}
          </g>
          {destaque && (
            <g className="destaque" aria-hidden="true">
              <path d={destaque.d} style={{ fill: cor(destaque.sigla) }} />
            </g>
          )}
          <g className="siglas" style={{ fontSize: fs }} aria-hidden="true">
            {[...rotulos.values()].map((r) => {
              const f = formas.find((x) => x.sigla === r.sigla)!
              if (r.modo === 'dentro' || r.modo === 'nenhum') {
                if (r.modo === 'nenhum' && r.sigla !== ativo) return null
                return <text key={r.sigla} style={{ ...atraso(f), fontSize: r.modo === 'dentro' ? r.tam : undefined }} x={r.x} y={r.y - (r.sigla === ativo ? 12 : 0)}>{r.sigla}</text>
              }
              return (
                <g key={r.sigla} className={`etiqueta${r.sigla === ativo ? ' ativa' : ''}`} style={atraso(f)} {...ponteiro(r.sigla)}>
                  {r.modo === 'fora' && (
                    <>
                      <line x1={r.ax} y1={r.ay} x2={r.px} y2={r.py} strokeWidth={Math.max(1.2, fs * .07)} />
                      <circle cx={r.ax} cy={r.ay} r={Math.max(2.2, fs * .14)} />
                    </>
                  )}
                  <rect x={r.x - r.w / 2} y={r.y - r.h / 2} width={r.w} height={r.h} rx={r.h / 2} style={{ fill: cor(r.sigla) }} />
                  <text x={r.x} y={r.y}>{r.sigla}</text>
                </g>
              )
            })}
          </g>
        </svg>
      </div>
    </div>
  )
}
