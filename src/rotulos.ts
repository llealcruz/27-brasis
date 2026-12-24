import type { Caixa, Forma } from './useMalha'

/**
 * Onde vai a sigla de cada região, para o tamanho de letra atual (`fs`, em unidades do mapa):
 * - "dentro": cabe na própria região, no centro (o caso comum). Se não couber no tamanho normal,
 *   tenta uma letra menor (`tam`) antes de ir para fora: regiões médias de mapas densos (Japão);
 * - "fora": região pequena demais; a sigla vai para uma etiqueta num espaço livre (de
 *   preferência o mar), ligada por uma linha. A etiqueta também é clicável;
 * - "moldura": arquipélago de ilhas miúdas (ex.: Açores) ou região dos "encartes" (fora de
 *   posição, ex.: Okinawa); ganha uma moldura clicável em volta, com a etiqueta na borda de baixo.
 * - "nenhum": sem lugar livre por perto (mapas muito densos, como o Japão no celular); a sigla só
 *   aparece quando a região é selecionada. A região continua clicável e aparece na busca.
 * Tudo é calculado sozinho a partir da malha, então vale para qualquer país novo.
 */
export type Rotulo =
  | { sigla: string; modo: 'dentro'; x: number; y: number; tam?: number }
  | { sigla: string; modo: 'nenhum'; x: number; y: number }
  | { sigla: string; modo: 'fora'; x: number; y: number; w: number; h: number; ax: number; ay: number; px: number; py: number }
  | { sigla: string; modo: 'moldura'; x: number; y: number; w: number; h: number; caixa: Caixa }

interface Ret { x0: number; y0: number; x1: number; y1: number }

const larguraTexto = (s: string, fs: number) => fs * 0.72 * [...s].length // Sora 600, maiúsculas
const ret = (x: number, y: number, w: number, h: number): Ret => ({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 })
const cruza = (a: Ret, b: Ret) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
const folga = (a: Ret, m: number): Ret => ({ x0: a.x0 - m, y0: a.y0 - m, x1: a.x1 + m, y1: a.y1 + m })

/** Segmentos p1-p2 e p3-p4 se cruzam? */
function segmentos(a: number[], b: number[]) {
  const [x1, y1, x2, y2] = a
  const [x3, y3, x4, y4] = b
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3)
  if (!d) return false
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d
  return t > 0 && t < 1 && u > 0 && u < 1
}

/** viewBox do mapa: a caixa do país, com folga para a espessura 3D (embaixo) e o destaque (em cima). */
export interface Quadro { x: number; y: number; w: number; h: number }
export function quadroDe(formas: Forma[]): Quadro {
  if (!formas.length) return { x: -10, y: -24, w: 820, h: 836 }
  const x0 = Math.min(...formas.map((f) => f.caixa[0][0])), y0 = Math.min(...formas.map((f) => f.caixa[0][1]))
  const x1 = Math.max(...formas.map((f) => f.caixa[1][0])), y1 = Math.max(...formas.map((f) => f.caixa[1][1]))
  return { x: x0 - 10, y: y0 - 24, w: x1 - x0 + 20, h: y1 - y0 + 56 }
}

// "Mapa de terra" em baixa resolução para achar o mar rápido.
const ESCALA = 0.5

let ctx: CanvasRenderingContext2D | null = null
const contexto = () => (ctx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }))

function mapaDeTerra(formas: Forma[], q: Quadro) {
  const c = contexto()!
  const W = Math.ceil(q.w * ESCALA), H = Math.ceil(q.h * ESCALA)
  c.canvas.width = W
  c.canvas.height = H
  c.setTransform(ESCALA, 0, 0, ESCALA, -q.x * ESCALA, -q.y * ESCALA)
  // Cada região pintada com uma cor = seu índice + 1 (no vermelho e verde), para saber qual região está em cada ponto.
  formas.forEach((f, k) => {
    c.fillStyle = `rgb(${(k + 1) & 255}, ${(k + 1) >> 8}, 0)`
    c.fill(new Path2D(f.d))
  })
  const px = c.getImageData(0, 0, W, H).data
  const pos = (x: number, y: number) => {
    const i = Math.floor((x - q.x) * ESCALA), j = Math.floor((y - q.y) * ESCALA)
    return i >= 0 && j >= 0 && i < W && j < H ? (j * W + i) * 4 : -1
  }
  return {
    terra: (x: number, y: number) => { const p = pos(x, y); return p >= 0 && px[p + 3] > 0 },
    // Só pixels opacos (fora das bordas suavizadas) dizem a região com certeza.
    regiaoEm: (x: number, y: number) => { const p = pos(x, y); return p >= 0 && px[p + 3] === 255 ? px[p] + px[p + 1] * 256 - 1 : -1 },
  }
}

/** `folgaX`: espaço livre (em unidades do mapa) dos lados do mapa na tela, onde as etiquetas também podem ir.
 *  Em cima não passa de y=0, para não ir para baixo da legenda. */
export function calcularRotulos(formas: Forma[], q: Quadro, fs: number, folgaX = 0): Map<string, Rotulo> {
  const LIMITE: Ret = { x0: q.x + 2 - folgaX, y0: q.y + 26, x1: q.x + q.w - 2 + folgaX, y1: q.y + q.h - 2 }
  const c = contexto()
  const saida = new Map<string, Rotulo>()
  if (!c || !formas.length) {
    for (const f of formas) saida.set(f.sigla, { sigla: f.sigla, modo: 'dentro', x: f.x, y: f.y })
    return saida
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  const ocupado: Ret[] = []
  const linhas: number[][] = []
  const pequenas: Forma[] = []

  // 1. Quem cabe dentro: a caixa do texto (com uma margem) tem que cair toda dentro da região.
  //    Primeiro no tamanho normal; depois numa letra 25% menor.
  const pontos = [[0, 0], [-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5], [-.5, 0], [.5, 0], [0, -.5], [0, .5]]
  for (const f of formas) {
    const caminho = new Path2D(f.d)
    const tenta = (t: number) => {
      const w = larguraTexto(f.sigla, t), h = t * 0.95
      const caixa = ret(f.x, f.y, w, h)
      const cabe = pontos.every(([dx, dy]) => c.isPointInPath(caminho, f.x + dx * (w + t * .1), f.y + dy * h * .85))
      return cabe && !ocupado.some((o) => cruza(o, caixa)) ? caixa : null
    }
    const normal = f.encarte ? null : tenta(fs)
    const menor = f.encarte || normal ? null : tenta(fs * 0.75)
    const caixa = normal ?? menor
    if (caixa) {
      saida.set(f.sigla, { sigla: f.sigla, modo: 'dentro', x: f.x, y: f.y, tam: normal ? undefined : fs * 0.75 })
      ocupado.push(folga(caixa, fs * .15))
    } else pequenas.push(f)
  }

  const { terra, regiaoEm } = mapaDeTerra(formas, q)
  // Etiqueta nunca cobre outra região que ficou sem sigla dentro: ela ficaria difícil de clicar.
  const semSigla = new Set(pequenas.map((f) => formas.indexOf(f)))
  const h = fs * 1.5
  const pilula = (s: string) => larguraTexto(s, fs) + fs * 0.95

  // 2. Arquipélagos de ilhas miúdas, sem uma ilha principal: moldura em volta de todas.
  for (const f of [...pequenas]) {
    const [[x0, y0], [x1, y1]] = f.caixa
    const espalhado = f.area / Math.max(1, (x1 - x0) * (y1 - y0)) < 0.2
    const arquipelago = f.partes >= 3 && espalhado && f.maior / f.area <= 0.5
    if (!f.encarte && !arquipelago) continue
    const m = fs * 0.7
    const caixa: Caixa = [[x0 - m, y0 - m], [x1 + m, y1 + m]]
    const w = pilula(f.sigla)
    const x = (x0 + x1) / 2, y = y1 + m
    saida.set(f.sigla, { sigla: f.sigla, modo: 'moldura', x, y, w, h, caixa })
    ocupado.push({ x0: caixa[0][0], y0: caixa[0][1], x1: caixa[1][0], y1: caixa[1][1] + h / 2 })
    pequenas.splice(pequenas.indexOf(f), 1)
  }

  // 3. As demais: etiqueta no melhor lugar livre por perto, de preferência no mar.
  const cx = formas.reduce((s, f) => s + f.x, 0) / formas.length
  const cy = formas.reduce((s, f) => s + f.y, 0) / formas.length
  pequenas.sort((a, b) => a.area - b.area)
  // Etiqueta não cobre o ponto de outra região pequena.
  for (const f of pequenas) ocupado.push(ret(f.x, f.y, fs * .5, fs * .5))
  for (const f of pequenas) {
    const w = pilula(f.sigla)
    const fora = Math.atan2(f.y - cy, f.x - cx)
    let melhor: { x: number; y: number; nota: number; linha: number[] } | null = null
    for (const dist of [1.7, 2.4, 3.2, 4.2]) {
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * Math.PI * 2
        const x = f.x + Math.cos(ang) * (dist * fs + w / 3)
        const y = f.y + Math.sin(ang) * dist * fs
        const r = ret(x, y, w, h)
        if (r.x0 < LIMITE.x0 || r.x1 > LIMITE.x1 || r.y0 < LIMITE.y0 || r.y1 > LIMITE.y1) continue
        if (ocupado.some((o) => cruza(o, r))) continue
        // Ponta da linha: o ponto da etiqueta mais perto da região.
        const px = Math.min(Math.max(f.x, r.x0), r.x1), py = Math.min(Math.max(f.y, r.y0), r.y1)
        const linha = [f.x, f.y, px, py]
        let emTerra = 0
        let cobre = false
        for (const ix of [r.x0 + 2, x, r.x1 - 2]) for (const iy of [r.y0 + 2, y, r.y1 - 2]) {
          emTerra += Number(terra(ix, iy))
          const k = regiaoEm(ix, iy)
          if (k >= 0 && semSigla.has(k) && formas[k] !== f) cobre = true
        }
        if (cobre) continue
        const cruzamentos = linhas.filter((l) => segmentos(l, linha)).length
        const nota = emTerra * 12 + dist * dist * 3.5 + cruzamentos * 250 + (1 - Math.cos(ang - fora)) * 14
        if (!melhor || nota < melhor.nota) melhor = { x, y, nota, linha }
      }
    }
    if (!melhor) {
      // Sem lugar livre por perto: melhor sem sigla do que uma etiqueta longe ou embolada.
      saida.set(f.sigla, { sigla: f.sigla, modo: 'nenhum', x: f.x, y: f.y })
      continue
    }
    const { x, y, linha } = melhor
    saida.set(f.sigla, { sigla: f.sigla, modo: 'fora', x, y, w, h, ax: f.x, ay: f.y, px: linha[2], py: linha[3] })
    ocupado.push(folga(ret(x, y, w, h), fs * .25))
    linhas.push(linha)
  }
  return saida
}
