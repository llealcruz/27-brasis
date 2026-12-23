import { GUIA_TEMA } from '../guia'
import type { Tema } from '../types'

interface Props { temas: Tema[]; valor: string; aoMudar: (id: string) => void }

const ADICIONAR = '+adicionar'

/** <select> nativo: acessível por padrão e abre o seletor do sistema no celular. */
export default function SeletorTema({ temas, valor, aoMudar }: Props) {
  return (
    <label className="seletor">
      <span>Tema da pesquisa</span>
      <select
        value={valor}
        onChange={(e) => {
          if (e.target.value !== ADICIONAR) return aoMudar(e.target.value)
          // A última opção não é um tema: abre o guia e mantém o tema atual selecionado.
          e.target.value = valor
          const aba = window.open(GUIA_TEMA, '_blank')
          if (aba) aba.opener = null
          else location.assign(GUIA_TEMA)
        }}
      >
        {temas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        <option disabled>──────────</option>
        <option value={ADICIONAR}>＋ Adicionar tema de pesquisa</option>
      </select>
    </label>
  )
}
