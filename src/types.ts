export interface Estado { uf: string; codigo: string; nome: string }

export interface Categoria { rotulo: string; cor: string }

export interface Dado {
  categoria: string
  titulo: string
  resumo: string
  fonte: string
  ano: string
  link: string
}

export interface DadosTema {
  categorias: Record<string, Categoria>
  estados: Record<string, Dado>
}

export interface Tema extends DadosTema { id: string; nome: string }
