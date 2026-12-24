/** Um estado, província, distrito… do país. `codigo` liga a região à malha do mapa. */
export interface Regiao { sigla: string; nome: string; codigo?: string }

/** Conteúdo de paises/<id>/pais.json. Detalhes de cada campo em CONTRIBUTING.md. */
export interface ConfigPais {
  nome: string
  titulo: string
  descricao: string
  padrao?: boolean
  divisao: { singular: string; plural: string; artigo: 'um' | 'uma' }
  malha: { chave: string; projecao?: 'plana' | 'mercator'; url?: string; creditos: string }
  fundo?: string[]
  textura?: 'grama' | 'sol' | 'azulejo' | 'ondas' | 'nenhuma'
  regioes: Regiao[]
  esquema?: Record<string, [number, number]>
  /** Regiões longe do resto (ilhas): o centro vai para `mover` ([longitude, latitude]) e o desenho
   *  é multiplicado por `escala`. Chave: a sigla. Ex.: { "AÇORES": { "mover": [-11.75, 41.15], "escala": 0.45 } } */
  encartes?: Record<string, { mover: [number, number]; escala?: number }>
}

export interface Pais extends ConfigPais {
  id: string
  bandeira: string
  /** URL do paises/<id>/malha.geojson empacotado pelo Vite, se existir. */
  malhaArquivo?: string
}

export interface Categoria { rotulo: string; cor: string }

export interface Dado {
  categoria: string
  titulo: string
  resumo: string
  fonte: string
  ano: string
  link: string
}

/** Conteúdo de paises/<id>/temas/<tema>.json. */
export interface ArquivoTema {
  nome: string
  ordem?: number
  categorias: Record<string, Categoria>
  regioes: Record<string, Dado>
}

export interface Tema extends ArquivoTema { id: string }
