import type { Tema } from '../types'

interface Props { temas: Tema[]; valor: string; aoMudar: (id: string) => void }

/** <select> nativo: acessível por padrão e abre o seletor do sistema no celular. */
export default function SeletorTema({ temas, valor, aoMudar }: Props) {
  return (
    <label className="seletor">
      <span>Tema da pesquisa</span>
      <select value={valor} onChange={(e) => aoMudar(e.target.value)}>
        {temas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
      </select>
    </label>
  )
}
