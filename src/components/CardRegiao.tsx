import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GUIA_CORRIGIR } from '../guia'
import type { Tema } from '../types'

interface Props {
  sigla: string
  nome: string
  tema: Tema
  modo: 'previa' | 'fixo' | 'folha'
  x: number
  y: number
  aoFechar: () => void
}

export default function CardRegiao({ sigla, nome, tema, modo, x, y, aoFechar }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const fechar = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ left: 0, top: 0 })
  const dado = tema.regioes[sigla]
  const categoria = tema.categorias[dado.categoria]

  // Posiciona perto do cursor sem sair da janela.
  useLayoutEffect(() => {
    if (modo === 'folha' || !ref.current) return
    const { offsetWidth: w, offsetHeight: h } = ref.current
    const left = x + 24 + w > innerWidth ? x - w - 24 : x + 24
    const top = Math.min(y - 40, innerHeight - h - 12)
    setPos({ left: Math.max(12, left), top: Math.max(12, top) })
  }, [x, y, modo, sigla, tema])

  useEffect(() => {
    if (modo !== 'previa') fechar.current?.focus({ preventScroll: true })
  }, [modo, sigla])

  return (
    <>
      {modo === 'folha' && <div className="fundo" onClick={aoFechar} />}
      <div
        ref={ref}
        className={`card card--${modo}`}
        style={modo === 'folha' ? undefined : pos}
        role={modo === 'previa' ? 'tooltip' : 'dialog'}
        aria-modal={modo === 'folha' || undefined}
        aria-label={`${nome} (${sigla})`}
        onKeyDown={(e) => {
          // Na folha inferior, o Tab circula dentro do card.
          if (modo !== 'folha' || e.key !== 'Tab') return
          const itens = ref.current!.querySelectorAll<HTMLElement>('button, a[href]')
          const borda = e.shiftKey ? itens[0] : itens[itens.length - 1]
          if (document.activeElement !== borda) return
          e.preventDefault()
          itens[e.shiftKey ? itens.length - 1 : 0].focus()
        }}
      >
        {modo !== 'previa' && (
          <button ref={fechar} className="fechar" onClick={aoFechar} aria-label="Fechar">×</button>
        )}
        <header>
          <h2>{nome}</h2>
          <span>{sigla}</span>
        </header>
        <p className="chip"><i style={{ background: categoria.cor }} />{categoria.rotulo}</p>
        <p className="titulo">{dado.titulo}</p>
        <p className="resumo">{dado.resumo}</p>
        {dado.fonte ? (
          <p className="fonte">
            Fonte: {dado.fonte}{dado.ano ? `, ${dado.ano}` : ' (ano não verificado)'}
            {dado.link && modo !== 'previa' && (
              <> · <a href={dado.link} target="_blank" rel="noreferrer">abrir link</a></>
            )}
          </p>
        ) : (
          <p className="fonte fonte--pendente">
            Fonte ainda não verificada
            {modo !== 'previa' && (
              <> · <a href={GUIA_CORRIGIR} target="_blank" rel="noreferrer">ajudar a verificar</a></>
            )}
          </p>
        )}
        {modo === 'previa' && dado.link && <p className="dica">Clique para fixar e abrir a fonte</p>}
      </div>
    </>
  )
}
