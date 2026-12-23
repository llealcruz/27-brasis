import { useEffect, useState } from 'react'
import { PAISES, usePais, useTemas } from './paises'
import { useMidia } from './hooks'
import { useMalha } from './useMalha'
import BuscaRegiao from './components/BuscaRegiao'
import CardRegiao from './components/CardRegiao'
import Legenda from './components/Legenda'
import Mapa from './components/Mapa'
import SeletorPais from './components/SeletorPais'
import SeletorTema from './components/SeletorTema'

interface Alvo { sigla: string; x: number; y: number }

export default function App() {
  const [pais, setPais] = usePais()
  const temas = useTemas(pais)
  const [temaId, setTemaId] = useState<string | null>(null)
  const [previa, setPrevia] = useState<Alvo | null>(null)
  const [fixo, setFixo] = useState<Alvo | null>(null)
  const [malha, tentarDeNovo] = useMalha(pais)
  const folha = useMidia('(max-width: 720px), (hover: none)')
  const semMovimento = useMidia('(prefers-reduced-motion: reduce)')

  // Ao trocar de país, mantém o tema se ele existir lá; senão usa o primeiro.
  const tema = temas?.find((t) => t.id === temaId) ?? temas?.[0]
  const alvo = fixo ?? previa
  const nomeDe = (sigla: string) => pais.regioes.find((r) => r.sigla === sigla)?.nome ?? sigla
  const { singular, artigo } = pais.divisao

  const elemento = (sigla: string) => document.querySelector<SVGPathElement>(`.estado[data-sigla="${sigla}"]`)

  function trocarPais(p: typeof pais) {
    setFixo(null)
    setPrevia(null)
    setPais(p)
  }

  function fechar() {
    const sigla = fixo?.sigla
    setFixo(null)
    setPrevia(null)
    // Devolve o foco à região sem reabrir a prévia.
    if (sigla) requestAnimationFrame(() => { elemento(sigla)?.focus({ preventScroll: true }); setPrevia(null) })
  }

  function buscar(sigla: string) {
    const el = elemento(sigla)
    if (!el) return
    el.scrollIntoView({ block: 'center', behavior: semMovimento ? 'auto' : 'smooth' })
    setTimeout(() => {
      const r = el.getBoundingClientRect()
      setFixo({ sigla, x: r.right, y: r.top })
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
        <div className="marca">
          <SeletorPais paises={PAISES} atual={pais} aoMudar={trocarPais} />
          <h1>{pais.titulo}</h1>
        </div>
        <div className="controles">
          <SeletorTema temas={temas ?? []} valor={tema?.id ?? ''} aoMudar={setTemaId} />
          <BuscaRegiao key={pais.id} pais={pais} aoEscolher={buscar} />
        </div>
      </header>
      {tema && <Legenda tema={tema} />}

      {malha.status === 'erro' && (
        <p className="aviso" role="status">
          {malha.formas.length ? 'Mapa esquemático: n' : 'N'}ão foi possível carregar o mapa.{' '}
          <button onClick={tentarDeNovo}>Tentar de novo</button>
        </p>
      )}

      {/* Ocupa o espaço que sobra na tela; o mapa se ajusta para caber inteiro. */}
      <div className="area-mapa">
        {malha.status === 'carregando' || !tema ? (
          <p className="aviso" role="status">Carregando o mapa…</p>
        ) : (
          <Mapa
            pais={pais}
            formas={malha.formas}
            tema={tema}
            ativo={alvo?.sigla ?? null}
            animar={!semMovimento}
            aoPairar={(sigla, x, y) => !folha && setPrevia(sigla ? { sigla, x, y } : null)}
            aoEscolher={(sigla, x, y) => setFixo({ sigla, x, y })}
          />
        )}
      </div>

      {alvo && tema && (
        <CardRegiao
          sigla={alvo.sigla}
          nome={nomeDe(alvo.sigla)}
          x={alvo.x}
          y={alvo.y}
          tema={tema}
          modo={folha ? 'folha' : fixo ? 'fixo' : 'previa'}
          aoFechar={fechar}
        />
      )}

      <footer>Passe o mouse ou toque em {artigo} {singular}. {pais.malha.creditos}</footer>
    </main>
  )
}
