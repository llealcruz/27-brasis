import type { Tema } from '../types'
import exportacoes from './exportacoes.json'
import curiosidades from './curiosidades.json'
import cidades from './cidades.json'
import pratos from './pratos.json'
import biomas from './biomas.json'

/** Para criar um tema: adicione o JSON nesta pasta e uma linha aqui. */
export const TEMAS: Tema[] = [
  { id: 'exportacoes', nome: 'Produtos mais exportados por estado', ...exportacoes },
  { id: 'curiosidades', nome: 'Curiosidades de cada estado', ...curiosidades },
  { id: 'cidades', nome: 'Maior cidade / capital e população', ...cidades },
  { id: 'pratos', nome: 'Prato típico de cada estado', ...pratos },
  { id: 'biomas', nome: 'Bioma predominante', ...biomas },
]
