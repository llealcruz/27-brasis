import { useCallback, useEffect, useState } from 'react'
import { geoIdentity, geoPath } from 'd3-geo'
import { ESTADOS } from './estados'

export interface Forma { uf: string; d: string; x: number; y: number }
export type Malha =
  | { status: 'carregando' }
  | { status: 'ok'; formas: Forma[] }
  | { status: 'erro'; formas: Forma[] }

export const LARGURA = 800
export const ALTURA = 780

const FONTES = [
  `${import.meta.env.BASE_URL}br-ufs.geojson`, // cópia local (npm run mapa)
  'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF',
]

/** Posições [coluna, linha] do mapa esquemático, usado só se a malha não carregar. */
const GRADE: Record<string, [number, number]> = {
  RR: [1, 0], AP: [3, 0], AM: [1, 1], PA: [2, 1], MA: [3, 1], CE: [4, 1], RN: [5, 1],
  AC: [0, 2], RO: [1, 2], MT: [2, 2], TO: [3, 2], PI: [4, 2], PB: [5, 2],
  MS: [2, 3], GO: [3, 3], BA: [4, 3], PE: [5, 2.999], DF: [3, 4], MG: [4, 4], AL: [5, 4],
  SP: [3, 5], RJ: [4, 5], ES: [5, 5], SE: [5.999, 4],
  PR: [3, 6], SC: [3, 7], RS: [2.999, 8],
}

function esquematico(): Forma[] {
  const L = 84
  return Object.entries(GRADE).map(([uf, [c, l]]) => {
    const x = 110 + Math.round(c) * L
    const y = 12 + Math.round(l) * L
    return { uf, x: x + 39, y: y + 39, d: `M${x + 10},${y}h58q10,0 10,10v58q0,10 -10,10h-58q-10,0 -10,-10v-58q0,-10 10,-10z` }
  })
}

async function carregar(): Promise<Forma[]> {
  for (const url of FONTES) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) })
      if (!res.ok) continue
      const geo = await res.json()
      const caminho = geoPath(geoIdentity().reflectY(true).fitSize([LARGURA, ALTURA], geo))
      const formas: Forma[] = []
      for (const f of geo.features) {
        const estado = ESTADOS.find((e) => e.codigo === String(f.properties.codarea))
        const d = caminho(f)
        if (!estado || !d) continue
        const [x, y] = caminho.centroid(f)
        formas.push({ uf: estado.uf, d, x, y })
      }
      if (formas.length === 27) return formas
    } catch {
      // tenta a próxima fonte
    }
  }
  throw new Error('malha indisponível')
}

export function useMalha(): [Malha, () => void] {
  const [malha, setMalha] = useState<Malha>({ status: 'carregando' })
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativo = true
    setMalha({ status: 'carregando' })
    carregar().then(
      (formas) => ativo && setMalha({ status: 'ok', formas }),
      () => ativo && setMalha({ status: 'erro', formas: esquematico() }),
    )
    return () => { ativo = false }
  }, [tentativa])

  return [malha, useCallback(() => setTentativa((t) => t + 1), [])]
}
