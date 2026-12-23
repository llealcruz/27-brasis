// Baixa de novo a malha oficial do IBGE para paises/br/malha.geojson (npm run mapa).
// O arquivo fica versionado no repositório, então o site não depende da API em produção.
import { writeFile } from 'node:fs/promises'

const url =
  'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF'

const res = await fetch(url)
if (!res.ok) throw new Error(`IBGE respondeu ${res.status}`)
const geo = await res.json()
if (geo.features?.length !== 27) throw new Error('Resposta inesperada: não vieram 27 UFs')
await writeFile(new URL('../paises/br/malha.geojson', import.meta.url), JSON.stringify(geo))
console.log('Malha salva em paises/br/malha.geojson')
