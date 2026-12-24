import { useEffect, useState } from 'react'
import { PAISES, usePais, useTemas } from './paises'
import { useMidia } from './hooks'
import { useMalha } from './useMalha'
import BuscaRegiao from './components/BuscaRegiao'
import CardRegiao from './components/CardRegiao'
import Legenda from './components/Legenda'
import Apoio from './components/Apoio'
import Mapa from './components/Mapa'
import SeletorPais from './components/SeletorPais'
import SeletorTema from './components/SeletorTema'

interface Alvo { sigla: string; x: number; y: number }

export default function App() {
  const [pais, setPais] = usePais()
  const temas = useTemas(pais)
  // O tema escolhido vale só para o país em que foi escolhido: trocar de país sempre abre o primeiro tema.
  const [escolha, setEscolha] = useState<{ pais: string; tema: string } | null>(null)
  const [previa, setPrevia] = useState<Alvo | null>(null)
  const [fixo, setFixo] = useState<Alvo | null>(null)
  const [malha, tentarDeNovo] = useMalha(pais)
  const folha = useMidia('(max-width: 720px), (hover: none)')
  const toque = useMidia('(hover: none)')
  const compacto = useMidia('(max-width: 720px)')
  const [creditos, setCreditos] = useState(false)
  const semMovimento = useMidia('(prefers-reduced-motion: reduce)')

  const tema = (escolha?.pais === pais.id && temas?.find((t) => t.id === escolha.tema)) || temas?.[0]
  const alvo = fixo ?? previa
  const nomeDe = (sigla: string) => pais.regioes.find((r) => r.sigla === sigla)?.nome ?? sigla
  const { singular, artigo } = pais.divisao

  const elemento = (sigla: string) => document.querySelector<SVGPathElement>(`.estado[data-sigla="${sigla}"]`)

  function trocarPais(p: typeof pais) {
    setFixo(null)
    setPrevia(null)
    // A animação de troca nasce da bandeira.
    const r = document.querySelector('.pais-botao')?.getBoundingClientRect()
    setPais(p, r && { x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  function fechar() {
    const sigla = fixo?.sigla
    setFixo(null)
    setPrevia(null)
    // Devolve o foco à região sem reabrir a prévia.
    if (sigla) requestAnimationFrame(() => { elemento(sigla)?.focus({ preventScroll: true }); setPrevia(null) })
  }

  function buscar(sigla: string) {
    // A página não rola: o mapa inteiro já está na tela.
    const r = elemento(sigla)?.getBoundingClientRect()
    if (r) setFixo({ sigla, x: r.right, y: r.top })
  }

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && fechar()
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Element
      if (!alvo.closest('.card, .estado, .etiqueta, .molduras, .fundo, .busca')) setFixo(null)
      if (!alvo.closest('footer')) setCreditos(false)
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
          <SeletorTema temas={temas ?? []} valor={tema?.id ?? ''} aoMudar={(id) => setEscolha({ pais: pais.id, tema: id })} />
          <BuscaRegiao key={pais.id} pais={pais} compacta={compacto} aoEscolher={buscar} />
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
            key={pais.id}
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

      {/* No celular, os créditos ficam atrás de um botão para o rodapé caber numa linha. */}
      <footer>
        <p className="rodape-texto">
          {toque ? 'Toque' : 'Passe o mouse ou toque'} em {artigo} {singular}.{' '}
          <span className="creditos">{pais.malha.creditos}</span>
          <button type="button" className="creditos-botao" aria-expanded={creditos} onClick={() => setCreditos((v) => !v)}>Créditos</button>
        </p>
        {creditos && <p className="creditos-pop" role="status">{pais.malha.creditos}</p>}
        <Apoio bandeira={pais.bandeira} />
      </footer>
    </main>
  )
}
