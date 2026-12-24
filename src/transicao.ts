import { flushSync } from 'react-dom'

/** Ponto da tela de onde a troca de país "nasce" (o botão da bandeira). */
export interface Origem { x: number; y: number }

/**
 * Troca de país com a View Transitions API: o país novo se revela num círculo que cresce a
 * partir da bandeira, o mapa antigo afunda e some, e as peças do mapa novo caem no lugar
 * (animação do próprio mapa, em styles.css). Sem suporte no navegador ou com "reduzir
 * movimento" ligado, troca direto.
 */
export function trocarComAnimacao(atualizar: () => void, origem?: Origem) {
  const raiz = document.documentElement
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!document.startViewTransition || semMovimento || document.visibilityState === 'hidden') {
    atualizar()
    return
  }

  const x = origem?.x ?? innerWidth / 2
  const y = origem?.y ?? innerHeight / 2
  raiz.style.setProperty('--vt-x', `${x}px`)
  raiz.style.setProperty('--vt-y', `${y}px`)
  raiz.style.setProperty('--vt-r', `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))}px`)

  // Só o mapa antigo ganha nome: assim ele anima sozinho (afundando) por cima da revelação.
  const mapaAntigo = document.querySelector<HTMLElement>('.palco')
  const nomear = (nome: string) => mapaAntigo?.style.setProperty('view-transition-name', nome)
  nomear('mapa-saindo')

  const t = document.startViewTransition(() => {
    flushSync(atualizar)
    nomear('')
  })
  t.ready.catch(() => {})
  t.finished.catch(() => {}).finally(() => nomear(''))
}
