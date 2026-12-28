import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { trocarComAnimacao, type Origem } from './transicao'
import { precarregarMalha } from './useMalha'
import type { ArquivoTema, ConfigPais, Pais, Tema } from './types'

// Tudo em paises/ é descoberto sozinho: basta criar a pasta ou o JSON, sem mexer em código.
const configs = import.meta.glob<ConfigPais>('/paises/*/pais.json', { eager: true, import: 'default' })
const bandeiras = import.meta.glob<string>('/paises/*/bandeira.svg', { eager: true, query: '?url', import: 'default' })
const malhas = import.meta.glob<string>('/paises/*/malha.geojson', { eager: true, query: '?url', import: 'default' })
// Temas só são baixados quando o país é aberto.
const temas = import.meta.glob<ArquivoTema>('/paises/*/temas/*.json', { import: 'default' })

export const PAISES: Pais[] = Object.entries(configs)
  .map(([caminho, config]) => {
    const id = caminho.split('/')[2]
    return {
      ...config,
      id,
      bandeira: bandeiras[`/paises/${id}/bandeira.svg`],
      malhaArquivo: malhas[`/paises/${id}/malha.geojson`],
    }
  })
  .sort((a, b) => Number(!!b.padrao) - Number(!!a.padrao) || a.nome.localeCompare(b.nome, 'pt-BR'))

export const PAIS_PADRAO = PAISES.find((p) => p.padrao) ?? PAISES[0]

async function carregarTemas(pais: Pais): Promise<Tema[]> {
  const pasta = `/paises/${pais.id}/temas/`
  const lista = await Promise.all(
    Object.entries(temas)
      .filter(([caminho]) => caminho.startsWith(pasta))
      .map(async ([caminho, carregar]) => ({ ...(await carregar()), id: caminho.slice(pasta.length, -'.json'.length) })),
  )
  // Primeiro os que têm "ordem"; depois os demais em ordem alfabética.
  return lista.sort((a, b) => (a.ordem ?? Infinity) - (b.ordem ?? Infinity) || a.nome.localeCompare(b.nome, 'pt-BR'))
}

const pedidosTemas = new Map<string, Promise<Tema[]>>()
const temasProntos = new Map<string, Tema[]>()

function precarregarTemas(pais: Pais): Promise<Tema[]> {
  let pedido = pedidosTemas.get(pais.id)
  if (!pedido) {
    pedido = carregarTemas(pais).then((t) => (temasProntos.set(pais.id, t), t))
    pedido.catch(() => pedidosTemas.delete(pais.id))
    pedidosTemas.set(pais.id, pedido)
  }
  return pedido
}

/** Baixa malha e temas antes da troca, para a animação já mostrar o país novo pronto.
 *  Se a rede estiver lenta, troca assim mesmo depois de um tempo (e mostra "Carregando…"). */
function precarregar(pais: Pais) {
  const tudo = Promise.all([precarregarMalha(pais), precarregarTemas(pais)]).catch(() => {})
  return Promise.race([tudo, new Promise((ok) => setTimeout(ok, 2500))])
}

// Para busca (Google): a descrição e o endereço canônico acompanham o país aberto.
// A do país padrão é a que está no index.html.
const SITE = 'https://27brasis.com.br/'
const descricaoPadrao = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? ''

function atualizarSeo(pais: Pais) {
  const padrao = pais.id === PAIS_PADRAO.id
  const descricao = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')
  if (descricao) {
    descricao.content = padrao
      ? descricaoPadrao
      : `Mapa interativo: ${pais.descricao}. Prato típico, festa popular, patrimônio, população e mais, com fontes oficiais.`
  }
  const canonico = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (canonico) canonico.href = padrao ? SITE : `${SITE}?pais=${pais.id}`
}

const daUrl = () => {
  const id = new URLSearchParams(location.search).get('pais')
  return PAISES.find((p) => p.id === id) ?? PAIS_PADRAO
}

/** País atual, guardado na URL (?pais=xx). O padrão (Brasil) fica sem parâmetro. */
export function usePais(): [Pais, (p: Pais, origem?: Origem) => void] {
  const [pais, setPais] = useState(daUrl)
  // Só vale o último pedido: cliques rápidos em vários países não se atropelam.
  const pedido = useRef(0)
  const atual = useRef(pais)

  const mudar = useCallback(async (p: Pais, origem?: Origem) => {
    const n = ++pedido.current
    await precarregar(p)
    if (n !== pedido.current || p.id === atual.current.id) return
    trocarComAnimacao(() => setPais(p), origem)
  }, [])

  useEffect(() => {
    const voltar = () => mudar(daUrl())
    addEventListener('popstate', voltar)
    return () => removeEventListener('popstate', voltar)
  }, [mudar])

  // Antes da pintura, para a animação já capturar o fundo novo.
  useLayoutEffect(() => {
    atual.current = pais
    document.title = `${pais.titulo} — ${pais.descricao}`
    atualizarSeo(pais)
    const raiz = document.documentElement.style
    if (pais.fundo) raiz.setProperty('--fundo-cores', pais.fundo.join(', '))
    else raiz.removeProperty('--fundo-cores')
    document.documentElement.dataset.textura = pais.textura ?? 'grama'
  }, [pais])

  const escolher = useCallback((p: Pais, origem?: Origem) => {
    const url = new URL(location.href)
    if (p.id === PAIS_PADRAO.id) url.searchParams.delete('pais')
    else url.searchParams.set('pais', p.id)
    history.pushState(null, '', url)
    mudar(p, origem)
  }, [mudar])

  return [pais, escolher]
}

/** Temas do país, ou null enquanto carregam. */
export function useTemas(pais: Pais): Tema[] | null {
  const [, setVersao] = useState(0)
  useEffect(() => {
    if (temasProntos.has(pais.id)) return
    let ativo = true
    precarregarTemas(pais).then(() => ativo && setVersao((v) => v + 1))
    return () => { ativo = false }
  }, [pais])
  return temasProntos.get(pais.id) ?? null
}
