import dados from './data/estados.json'
import type { Estado } from './types'

export const ESTADOS: Estado[] = dados
export const porUf = Object.fromEntries(ESTADOS.map((e) => [e.uf, e])) as Record<string, Estado>
