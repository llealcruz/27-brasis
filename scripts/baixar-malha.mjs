// Salva a malha oficial do IBGE em public/, para o site não depender da API em produção.
import { writeFile } from 'node:fs/promises'

const url =
  'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF'

const res = await fetch(url)
if (!res.ok) throw new Error(`IBGE respondeu ${res.status}`)
const geo = await res.json()
if (geo.features?.length !== 27) throw new Error('Resposta inesperada: não vieram 27 UFs')
await writeFile(new URL('../public/br-ufs.geojson', import.meta.url), JSON.stringify(geo))
console.log('Malha salva em public/br-ufs.geojson')
