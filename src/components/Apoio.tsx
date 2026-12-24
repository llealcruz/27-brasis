import { useEffect, useRef, useState } from 'react'
import { codigoPix } from '../pix'

const CODIGO = codigoPix()

// Perfuração do selo: furinhos em volta de toda a borda (viewBox 40 × 32).
const FUROS = [
  ...Array.from({ length: 11 }, (_, i) => [i * 4, 0]),
  ...Array.from({ length: 11 }, (_, i) => [i * 4, 32]),
  ...Array.from({ length: 7 }, (_, i) => [0, 4 + i * 4]),
  ...Array.from({ length: 7 }, (_, i) => [40, 4 + i * 4]),
]

/** Selo postal com a bandeira do país aberto, que abre o cartão de apoio por PIX. */
export default function Apoio({ bandeira }: { bandeira: string }) {
  const janela = useRef<HTMLDialogElement>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!copiado) return
    const t = setTimeout(() => setCopiado(false), 2500)
    return () => clearTimeout(t)
  }, [copiado])

  async function abrir() {
    janela.current?.showModal()
    if (qr) return
    // O gerador de QR só é baixado quando alguém abre o cartão.
    const { encode } = await import('uqr')
    const { data } = encode(CODIGO, { ecc: 'M', border: 2 })
    let d = ''
    data.forEach((linha, y) => linha.forEach((preto, x) => { if (preto) d += `M${x} ${y}h1v1h-1z` }))
    setQr(`${data.length}|${d}`)
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(CODIGO)
    } catch {
      // Navegadores antigos: copia por um campo de texto escondido.
      const t = document.createElement('textarea')
      t.value = CODIGO
      t.style.position = 'fixed'
      t.style.opacity = '0'
      janela.current?.append(t)
      t.select()
      document.execCommand('copy')
      t.remove()
    }
    setCopiado(true)
  }

  const [lado, caminho] = qr?.split('|') ?? []

  return (
    <>
      <button type="button" className="selo" onClick={abrir} aria-label="Apoie o 27 Brasis" aria-haspopup="dialog">
        <svg viewBox="-1 -1 42 34" aria-hidden="true">
          <defs>
            <mask id="selo-furos">
              <rect x="-1" y="-1" width="42" height="34" fill="#fff" />
              {FUROS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.35" fill="#000" />)}
            </mask>
          </defs>
          <rect width="40" height="32" fill="#fbf8f1" mask="url(#selo-furos)" />
          <image href={bandeira} x="4" y="4" width="32" height="24" preserveAspectRatio="xMidYMid slice" />
          <rect x="4" y="4" width="32" height="24" fill="none" stroke="rgb(0 0 0 / .15)" strokeWidth=".6" />
          {/* Carimbo: círculo com um coração e as ondas do correio. */}
          <g className="selo-carimbo" fill="none" stroke="#1d211f" strokeWidth="1.1">
            <circle cx="28" cy="11" r="6.5" />
            <path d="M28 14.2c-2.6-1.7-3.6-2.9-3.6-4.1 0-1 .8-1.7 1.7-1.7.8 0 1.4.4 1.9 1.1.5-.7 1.1-1.1 1.9-1.1.9 0 1.7.7 1.7 1.7 0 1.2-1 2.4-3.6 4.1z" fill="#1d211f" stroke="none" />
            <path d="M16 6.5q2-1.6 4 0t4 0M16 10q2-1.6 4 0t4 0M16 13.5q2-1.6 4 0t4 0" />
          </g>
        </svg>
        <span className="selo-dica">Apoie o 27 Brasis</span>
      </button>

      <dialog
        ref={janela}
        className="apoio"
        aria-labelledby="apoio-titulo"
        onClick={(e) => e.target === janela.current && janela.current.close()}
      >
        <div className="apoio-corpo">
          <button type="button" className="fechar" aria-label="Fechar" onClick={() => janela.current?.close()}>×</button>
          <h2 id="apoio-titulo">Apoie o 27 Brasis</h2>
          <p>Gostou do mapa? Um PIX de qualquer valor ajuda a manter o site no ar e a trazer mais curiosidades.</p>
          <div className="apoio-qr">
            {caminho ? (
              <svg viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label="QR Code do PIX">
                <rect width={lado} height={lado} fill="#fff" />
                <path d={caminho} fill="#1d211f" shapeRendering="crispEdges" />
              </svg>
            ) : <span>Gerando o QR Code…</span>}
          </div>
          <p className="apoio-como apoio-como--qr">Abra o app do seu banco, escolha <b>Pix → Ler QR Code</b> e aponte para a tela.</p>
          <button type="button" className="apoio-copiar" onClick={copiar}>
            {copiado ? 'Código copiado ✓' : 'Copiar código PIX'}
          </button>
          <p className="apoio-como">No app do banco, cole em <b>Pix → Pix Copia e Cola</b>. Você escolhe o valor.</p>
          <p className="apoio-recebedor">Recebedor: Luã Leal Cruz</p>
          <p className="sr-only" role="status">{copiado ? 'Código PIX copiado' : ''}</p>
        </div>
      </dialog>
    </>
  )
}
