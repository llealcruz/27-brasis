import { useCallback, useEffect, useState } from 'react'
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

const daUrl = () => {
  const id = new URLSearchParams(location.search).get('pais')
  return PAISES.find((p) => p.id === id) ?? PAIS_PADRAO
}

/** País atual, guardado na URL (?pais=xx). O padrão (Brasil) fica sem parâmetro. */
export function usePais(): [Pais, (p: Pais) => void] {
  const [pais, setPais] = useState(daUrl)

  useEffect(() => {
    const voltar = () => setPais(daUrl())
    addEventListener('popstate', voltar)
    return () => removeEventListener('popstate', voltar)
  }, [])

  useEffect(() => {
    document.title = `${pais.titulo} — ${pais.descricao}`
    const raiz = document.documentElement.style
    if (pais.fundo) raiz.setProperty('--fundo-cores', pais.fundo.join(', '))
    else raiz.removeProperty('--fundo-cores')
    document.documentElement.dataset.textura = pais.textura ?? 'grama'
  }, [pais])

  const escolher = useCallback((p: Pais) => {
    const url = new URL(location.href)
    if (p.id === PAIS_PADRAO.id) url.searchParams.delete('pais')
    else url.searchParams.set('pais', p.id)
    history.pushState(null, '', url)
    setPais(p)
  }, [])

  return [pais, escolher]
}

/** Temas do país, ou null enquanto carregam. */
export function useTemas(pais: Pais): Tema[] | null {
  const [carregados, setCarregados] = useState<{ id: string; temas: Tema[] } | null>(null)
  useEffect(() => {
    let ativo = true
    carregarTemas(pais).then((t) => ativo && setCarregados({ id: pais.id, temas: t }))
    return () => { ativo = false }
  }, [pais])
  return carregados?.id === pais.id ? carregados.temas : null
}
