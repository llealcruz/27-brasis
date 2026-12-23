import { useEffect, useState } from 'react'
import { TEMAS } from './data/temas'
import { useMidia } from './hooks'
import { useMalha } from './useMalha'
import BuscaEstado from './components/BuscaEstado'
import CardEstado from './components/CardEstado'
import Legenda from './components/Legenda'
import MapaBrasil from './components/MapaBrasil'
import SeletorTema from './components/SeletorTema'

interface Alvo { uf: string; x: number; y: number }

export default function App() {
  const [temaId, setTemaId] = useState(TEMAS[0].id)
  const [previa, setPrevia] = useState<Alvo | null>(null)
  const [fixo, setFixo] = useState<Alvo | null>(null)
  const [malha, tentarDeNovo] = useMalha()
  const folha = useMidia('(max-width: 720px), (hover: none)')
  const semMovimento = useMidia('(prefers-reduced-motion: reduce)')

  const tema = TEMAS.find((t) => t.id === temaId)!
  const alvo = fixo ?? previa

  const elemento = (uf: string) => document.querySelector<SVGPathElement>(`.estado[data-uf="${uf}"]`)

  function fechar() {
    const uf = fixo?.uf
    setFixo(null)
    setPrevia(null)
    // Devolve o foco ao estado sem reabrir a prévia.
    if (uf) requestAnimationFrame(() => { elemento(uf)?.focus({ preventScroll: true }); setPrevia(null) })
  }

  function buscar(uf: string) {
    const el = elemento(uf)
    if (!el) return
    el.scrollIntoView({ block: 'center', behavior: semMovimento ? 'auto' : 'smooth' })
    setTimeout(() => {
      const r = el.getBoundingClientRect()
      setFixo({ uf, x: r.right, y: r.top })
    }, semMovimento ? 0 : 350)
  }

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && fechar()
    const fora = (e: PointerEvent) => {
      if (!(e.target as Element).closest('.card, .estado, .fundo, .busca')) setFixo(null)
    }
    addEventListener('keydown', tecla)
    addEventListener('pointerdown', fora)
    return () => { removeEventListener('keydown', tecla); removeEventListener('pointerdown', fora) }
  })

  return (
    <main>
      <header className="topo">
        <h1>27 Brasis</h1>
        <div className="controles">
          <SeletorTema temas={TEMAS} valor={temaId} aoMudar={setTemaId} />
          <BuscaEstado aoEscolher={buscar} />
        </div>
      </header>
      <Legenda tema={tema} />

      {malha.status === 'erro' && (
        <p className="aviso" role="status">
          Mapa esquemático: não foi possível carregar a malha do IBGE.{' '}
          <button onClick={tentarDeNovo}>Tentar de novo</button>
        </p>
      )}

      {/* Ocupa o espaço que sobra na tela; o mapa se ajusta para caber inteiro. */}
      <div className="area-mapa">
        {malha.status === 'carregando' ? (
          <p className="aviso" role="status">Carregando o mapa…</p>
        ) : (
          <MapaBrasil
            formas={malha.formas}
            tema={tema}
            ativo={alvo?.uf ?? null}
            animar={!semMovimento}
            aoPairar={(uf, x, y) => !folha && setPrevia(uf ? { uf, x, y } : null)}
            aoEscolher={(uf, x, y) => setFixo({ uf, x, y })}
          />
        )}
      </div>

      {alvo && (
        <CardEstado
          uf={alvo.uf}
          x={alvo.x}
          y={alvo.y}
          tema={tema}
          modo={folha ? 'folha' : fixo ? 'fixo' : 'previa'}
          aoFechar={fechar}
        />
      )}

      <footer>Passe o mouse ou toque em um estado. Malha territorial: IBGE.</footer>
    </main>
  )
}
