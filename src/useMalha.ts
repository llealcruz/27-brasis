import { useCallback, useEffect, useState } from 'react'
import { geoArea, geoIdentity, geoMercator, geoPath } from 'd3-geo'
import type { Pais } from './types'

/** `enclave`: região cercada por outra (ex.: DF dentro de GO); é desenhada por último.
 *  `caixa`, `area`, `maior` (área do maior polígono) e `partes` (nº de polígonos) servem para decidir onde vai a sigla (ver rotulos.ts). */
export interface Forma {
  sigla: string; d: string; x: number; y: number; enclave: boolean
  caixa: Caixa; area: number; maior: number; partes: number
  /** Veio de "encartes" (fora de posição): ganha moldura. */
  encarte: boolean
}
export type Malha =
  | { status: 'carregando' }
  | { status: 'ok'; formas: Forma[] }
  | { status: 'erro'; formas: Forma[] }

export const LARGURA = 800
export const ALTURA = 780

export type Caixa = [[number, number], [number, number]]
const dentro = (a: Caixa, b: Caixa) => a[0][0] >= b[0][0] && a[0][1] >= b[0][1] && a[1][0] <= b[1][0] && a[1][1] <= b[1][1]

/** Mapa de quadrados, usado só se a malha não carregar e o país tiver "esquema". */
function esquematico(pais: Pais): Forma[] {
  const L = 84
  const pos = Object.values(pais.esquema ?? {})
  if (!pos.length) return []
  const colunas = Math.max(...pos.map(([c]) => c)) + 1
  const linhas = Math.max(...pos.map(([, l]) => l)) + 1
  const x0 = (LARGURA - colunas * L) / 2
  const y0 = Math.max(0, (ALTURA - linhas * L) / 2)
  return Object.entries(pais.esquema ?? {}).map(([sigla, [c, l]]) => {
    const x = x0 + c * L
    const y = y0 + l * L
    return { sigla, x: x + 39, y: y + 39, enclave: false, caixa: [[x, y], [x + 78, y + 78]], area: 78 * 78, maior: 78 * 78, partes: 1, encarte: false, d: `M${x + 10},${y}h58q10,0 10,10v58q0,10 -10,10h-58q-10,0 -10,-10v-58q0,-10 10,-10z` }
  })
}

/** Para a sigla: em MultiPolygon (ex.: Terra do Fogo + Malvinas) usa só o maior polígono,
 *  senão o centro cairia no mar entre as ilhas. */
function maiorPedaco(f: any, caminho: ReturnType<typeof geoPath>) {
  if (f.geometry?.type !== 'MultiPolygon') return f
  const pedacos = f.geometry.coordinates.map((coordinates: unknown) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates } }))
  return pedacos.reduce((a: typeof f, b: typeof f) => (caminho.area(b) > caminho.area(a) ? b : a))
}

/** O d3 desenha na esfera e espera o contorno externo em sentido horário; o GeoJSON moderno
 *  (RFC 7946) usa o anti-horário. Um polígono "ao contrário" vira o mundo inteiro menos ele,
 *  então invertemos os anéis de todo polígono com área maior que meia esfera. */
function acertarOrientacao(geo: { features: { geometry?: { type: string; coordinates: unknown } }[] }) {
  for (const f of geo.features) {
    const g = f.geometry
    if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) continue
    const poligonos = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as number[][][][]
    for (const aneis of poligonos) {
      if (geoArea({ type: 'Polygon', coordinates: aneis }) > 2 * Math.PI) aneis.forEach((anel) => anel.reverse())
    }
  }
}

type Geo = { features: { properties?: Record<string, unknown>; geometry?: { type: string; coordinates: unknown } }[] }

/** "encartes" do pais.json: leva a região (ex.: ilhas distantes) para perto do resto e a reduz,
 *  antes de projetar. O centro da caixa da região vai para `mover`; o resto escala em volta dele. */
function aplicarEncartes(geo: Geo, pais: Pais, siglaDe: (f: Geo['features'][number]) => string | undefined) {
  const encartes = pais.encartes
  if (!encartes) return
  const pontos = (c: unknown): number[][] =>
    typeof (c as unknown[])[0] === 'number' ? [c as number[]] : (c as unknown[]).flatMap(pontos)
  for (const [sigla, { mover, escala = 1 }] of Object.entries(encartes)) {
    const partes = geo.features.filter((f) => f.geometry && siglaDe(f) === sigla)
    const todos = partes.flatMap((f) => pontos(f.geometry!.coordinates))
    if (!todos.length) continue
    const xs = todos.map((p) => p[0]), ys = todos.map((p) => p[1])
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
    for (const p of todos) {
      p[0] = mover[0] + (p[0] - cx) * escala
      p[1] = mover[1] + (p[1] - cy) * escala
    }
  }
}

async function carregar(pais: Pais): Promise<Forma[]> {
  const fontes = [pais.malhaArquivo, pais.malha.url].filter((u): u is string => !!u)
  const porCodigo = new Map(pais.regioes.map((r) => [r.codigo ?? r.sigla, r.sigla]))
  for (const url of fontes) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) })
      if (!res.ok) continue
      const geo = await res.json()
      aplicarEncartes(geo, pais, (f) => porCodigo.get(String(f.properties?.[pais.malha.chave])))
      acertarOrientacao(geo)
      const tamanho: [number, number] = [LARGURA, ALTURA]
      const projecao = pais.malha.projecao === 'plana'
        ? geoIdentity().reflectY(true).fitSize(tamanho, geo)
        : geoMercator().fitSize(tamanho, geo)
      const caminho = geoPath(projecao)
      // Uma região pode vir em mais de uma feature (ilhas): junta os desenhos e usa o centro da maior.
      const regioes = new Map<string, { d: string; x: number; y: number; area: number; total: number; maior: number; partes: number; caixa: Caixa }>()
      for (const f of geo.features) {
        const sigla = porCodigo.get(String(f.properties?.[pais.malha.chave]))
        const d = caminho(f)
        if (!sigla || !d) continue
        const area = caminho.area(f)
        const pedaco = maiorPedaco(f, caminho)
        const [x, y] = caminho.centroid(pedaco)
        const maior = caminho.area(pedaco)
        const caixa = caminho.bounds(f) as Caixa
        const partes = f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates.length : 1
        const atual = regioes.get(sigla)
        if (!atual) regioes.set(sigla, { d, x, y, area, total: area, maior, partes, caixa })
        else {
          atual.d += d
          atual.total += area
          atual.partes += partes
          atual.maior = Math.max(atual.maior, maior)
          atual.caixa = [[Math.min(atual.caixa[0][0], caixa[0][0]), Math.min(atual.caixa[0][1], caixa[0][1])],
            [Math.max(atual.caixa[1][0], caixa[1][0]), Math.max(atual.caixa[1][1], caixa[1][1])]]
          if (area > atual.area) Object.assign(atual, { x, y, area })
        }
      }
      if (regioes.size !== pais.regioes.length) continue
      const lista = [...regioes]
      return lista.map(([sigla, r]) => ({
        sigla, d: r.d, x: r.x, y: r.y, caixa: r.caixa, area: r.total, maior: r.maior, partes: r.partes, encarte: !!pais.encartes?.[sigla],
        enclave: lista.some(([outra, o]) => outra !== sigla && dentro(r.caixa, o.caixa)),
      }))
    } catch {
      // tenta a próxima fonte
    }
  }
  throw new Error('malha indisponível')
}

// Cache por país: a troca de país espera a malha ficar pronta antes de animar, e voltar a um país já visto é instantâneo.
const pedidos = new Map<string, Promise<Forma[]>>()
const prontas = new Map<string, Forma[]>()

/** Baixa (uma vez só) a malha do país. Se falhar, a próxima chamada tenta de novo. */
export function precarregarMalha(pais: Pais): Promise<Forma[]> {
  let pedido = pedidos.get(pais.id)
  if (!pedido) {
    pedido = carregar(pais).then((formas) => (prontas.set(pais.id, formas), formas))
    pedido.catch(() => pedidos.delete(pais.id))
    pedidos.set(pais.id, pedido)
  }
  return pedido
}

export function useMalha(pais: Pais): [Malha, () => void] {
  // Guarda de qual país é a malha, para nunca misturar o desenho de um país com os dados de outro.
  const [falhou, setFalhou] = useState<string | null>(null)
  const [, setVersao] = useState(0)
  const [tentativa, setTentativa] = useState(0)
  const pronta = prontas.get(pais.id)

  useEffect(() => {
    if (prontas.has(pais.id)) return
    let ativo = true
    setFalhou(null)
    precarregarMalha(pais).then(
      () => ativo && setVersao((v) => v + 1),
      () => ativo && setFalhou(pais.id),
    )
    return () => { ativo = false }
  }, [pais, tentativa])

  const atual: Malha = pronta
    ? { status: 'ok', formas: pronta }
    : falhou === pais.id ? { status: 'erro', formas: esquematico(pais) } : { status: 'carregando' }
  return [atual, useCallback(() => setTentativa((t) => t + 1), [])]
}
