// Confere todos os países e temas em paises/. Roda em todo PR (GitHub Actions) e antes do build.
// Uso: npm run validar
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('../paises/', import.meta.url))
const erros = []
const avisos = []
const erro = (arquivo, msg) => erros.push(`${arquivo}: ${msg}`)
const aviso = (arquivo, msg) => avisos.push(`${arquivo}: ${msg}`)

const texto = (v) => typeof v === 'string' && v.trim() !== ''
const COR = /^#[0-9a-f]{6}$/i
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/

function lerJson(caminho, rotulo) {
  try {
    return JSON.parse(readFileSync(caminho, 'utf8'))
  } catch (e) {
    erro(rotulo, `JSON inválido (${e.message})`)
    return null
  }
}

function camposExtras(obj, permitidos, rotulo) {
  for (const k of Object.keys(obj)) {
    if (!permitidos.includes(k)) aviso(rotulo, `campo desconhecido "${k}" (ignorado pelo site)`)
  }
}

function validarPais(id) {
  const pasta = join(RAIZ, id)
  const r = `paises/${id}`
  if (!/^[a-z]{2}$/.test(id)) erro(r, 'o nome da pasta deve ser o código ISO do país, com 2 letras minúsculas (ex.: br, pt, ar)')
  if (!existsSync(join(pasta, 'bandeira.svg'))) erro(r, 'falta bandeira.svg')
  if (!existsSync(join(pasta, 'pais.json'))) {
    erro(r, 'falta pais.json')
    return null
  }

  const rp = `${r}/pais.json`
  const p = lerJson(join(pasta, 'pais.json'), rp)
  if (!p) return null
  camposExtras(p, ['nome', 'titulo', 'descricao', 'padrao', 'divisao', 'malha', 'fundo', 'textura', 'regioes', 'esquema', 'encartes'], rp)
  for (const c of ['nome', 'titulo', 'descricao']) {
    if (!texto(p[c])) erro(rp, `"${c}" é obrigatório (texto)`)
  }
  if (p.padrao !== undefined && typeof p.padrao !== 'boolean') erro(rp, '"padrao" deve ser true ou false')

  const d = p.divisao
  if (!d || !texto(d.singular) || !texto(d.plural) || !['um', 'uma'].includes(d.artigo)) {
    erro(rp, '"divisao" precisa de "singular", "plural" e "artigo" ("um" ou "uma"), ex.: { "singular": "província", "plural": "províncias", "artigo": "uma" }')
  }

  const regioes = Array.isArray(p.regioes) ? p.regioes : []
  if (!regioes.length) erro(rp, '"regioes" deve ser uma lista com todas as divisões do país')
  const siglas = new Set()
  const codigos = new Set()
  regioes.forEach((reg, i) => {
    if (!texto(reg?.sigla) || !texto(reg?.nome)) {
      erro(rp, `regioes[${i}] precisa de "sigla" e "nome"`)
      return
    }
    if (siglas.has(reg.sigla)) erro(rp, `sigla repetida: ${reg.sigla}`)
    siglas.add(reg.sigla)
    const codigo = String(reg.codigo ?? reg.sigla)
    if (codigos.has(codigo)) erro(rp, `código repetido: ${codigo}`)
    codigos.add(codigo)
  })

  const m = p.malha
  const temArquivo = existsSync(join(pasta, 'malha.geojson'))
  if (!m || !texto(m.chave) || !texto(m.creditos)) {
    erro(rp, '"malha" precisa de "chave" e "creditos"')
  } else {
    if (m.projecao !== undefined && !['plana', 'mercator'].includes(m.projecao)) erro(rp, '"malha.projecao" deve ser "plana" ou "mercator"')
    if (m.url !== undefined && !/^https:\/\//.test(m.url)) erro(rp, '"malha.url" deve começar com https://')
    if (!temArquivo && !m.url) erro(r, 'falta malha.geojson (ou "malha.url" no pais.json)')
  }
  if (temArquivo && m && texto(m.chave)) {
    const rm = `${r}/malha.geojson`
    const kb = statSync(join(pasta, 'malha.geojson')).size / 1024
    if (kb > 1500) erro(rm, `arquivo muito grande (${Math.round(kb)} KB); simplifique para menos de 1500 KB (ex.: mapshaper.org)`)
    const geo = lerJson(join(pasta, 'malha.geojson'), rm)
    if (geo) {
      if (geo.type !== 'FeatureCollection' || !Array.isArray(geo.features)) {
        erro(rm, 'deve ser um GeoJSON do tipo FeatureCollection')
      } else {
        const naMalha = new Set(geo.features.map((f) => String(f.properties?.[m.chave])))
        const faltam = [...codigos].filter((c) => !naMalha.has(c))
        if (faltam.length) erro(rm, `nenhuma feature com "${m.chave}" igual a: ${faltam.join(', ')} (confira o "codigo" das regiões e a "malha.chave")`)
      }
    }
  }

  if (p.fundo !== undefined && (!Array.isArray(p.fundo) || p.fundo.length < 2 || !p.fundo.every(texto))) {
    erro(rp, '"fundo" deve ser uma lista de cores do centro para as bordas, ex.: ["#86c25c 0%", "#1d4a86 100%"]')
  }
  if (p.textura !== undefined && !['grama', 'sol', 'azulejo', 'ondas', 'nenhuma'].includes(p.textura)) erro(rp, '"textura" deve ser "grama", "sol", "azulejo", "ondas" ou "nenhuma"')
  if (p.encartes !== undefined) {
    if (!p.encartes || typeof p.encartes !== 'object' || Array.isArray(p.encartes)) erro(rp, '"encartes" deve ser um objeto, ex.: { "AÇORES": { "mover": [-11.75, 41.15], "escala": 0.45 } }')
    else for (const [s, e] of Object.entries(p.encartes)) {
      const re = `"encartes.${s}"`
      if (!siglas.has(s)) erro(rp, `${re}: sigla desconhecida (use a "sigla" da região)`)
      const [lon, lat] = Array.isArray(e?.mover) ? e.mover : []
      if (e?.mover?.length !== 2 || !(Math.abs(lon) <= 180) || !(Math.abs(lat) <= 90)) erro(rp, `${re}: "mover" deve ser [longitude, latitude], ex.: [-11.75, 41.15]`)
      if (e?.escala !== undefined && !(typeof e.escala === 'number' && e.escala > 0 && e.escala <= 5)) erro(rp, `${re}: "escala" deve ser um número entre 0 e 5 (1 = tamanho real)`)
    }
  }
  if (p.esquema !== undefined) {
    for (const [s, pos] of Object.entries(p.esquema)) {
      if (!siglas.has(s)) erro(rp, `"esquema" tem sigla desconhecida: ${s}`)
      if (!Array.isArray(pos) || pos.length !== 2 || !pos.every((n) => Number.isInteger(n) && n >= 0)) erro(rp, `"esquema.${s}" deve ser [coluna, linha]`)
    }
  }

  const pastaTemas = join(pasta, 'temas')
  const arquivos = existsSync(pastaTemas) ? readdirSync(pastaTemas).filter((a) => a.endsWith('.json')) : []
  if (!arquivos.length) erro(r, 'o país precisa de pelo menos um tema em temas/')
  const nomes = new Map()
  for (const a of arquivos) {
    const nome = validarTema(join(pastaTemas, a), `${r}/temas/${a}`, siglas)
    if (!nome) continue
    if (nomes.has(nome)) erro(`${r}/temas/${a}`, `"nome" igual ao de temas/${nomes.get(nome)}`)
    nomes.set(nome, a)
  }
  return { ...p, temas: arquivos.length }
}

function validarTema(caminho, r, siglas) {
  const id = caminho.split(/[\\/]/).pop().slice(0, -'.json'.length)
  if (!ID.test(id)) erro(r, 'nome do arquivo: use só letras minúsculas sem acento, números e hífen (ex.: festas-juninas.json)')
  const t = lerJson(caminho, r)
  if (!t) return null
  camposExtras(t, ['nome', 'ordem', 'categorias', 'regioes'], r)
  if (!texto(t.nome)) erro(r, '"nome" é obrigatório: é o texto que aparece no seletor de tema')
  if (t.ordem !== undefined && !Number.isFinite(t.ordem)) erro(r, '"ordem" deve ser um número')

  const cats = t.categorias && typeof t.categorias === 'object' ? t.categorias : {}
  if (!Object.keys(cats).length) erro(r, '"categorias" precisa de pelo menos uma categoria')
  for (const [c, v] of Object.entries(cats)) {
    if (!texto(v?.rotulo)) erro(r, `categorias.${c}: falta "rotulo"`)
    if (!COR.test(v?.cor ?? '')) erro(r, `categorias.${c}: "cor" deve estar no formato #rrggbb`)
  }

  const regs = t.regioes && typeof t.regioes === 'object' ? t.regioes : {}
  const faltam = [...siglas].filter((s) => !(s in regs))
  const sobram = Object.keys(regs).filter((s) => !siglas.has(s))
  if (faltam.length) erro(r, `faltam regiões: ${faltam.join(', ')} (o tema precisa cobrir todas; use uma categoria "A confirmar" onde não houver dado)`)
  if (sobram.length) erro(r, `siglas que não existem no pais.json: ${sobram.join(', ')}`)
  const usadas = new Set()
  for (const [s, v] of Object.entries(regs)) {
    const rr = `${r} → ${s}`
    if (!v || typeof v !== 'object') {
      erro(rr, 'deve ser um objeto')
      continue
    }
    camposExtras(v, ['categoria', 'titulo', 'resumo', 'fonte', 'ano', 'link'], rr)
    if (!texto(v.categoria)) erro(rr, '"categoria" é obrigatório')
    else if (!(v.categoria in cats)) erro(rr, `categoria "${v.categoria}" não existe em "categorias"`)
    usadas.add(v.categoria)
    for (const c of ['titulo', 'resumo']) {
      if (!texto(v[c])) erro(rr, `"${c}" é obrigatório`)
    }
    // "fonte" e "ano" podem ficar "" enquanto não forem verificados (o site mostra "Fonte ainda não verificada").
    for (const c of ['fonte', 'ano']) {
      if (typeof v[c] !== 'string') erro(rr, `"${c}" deve ser um texto (use "" se ainda não foi verificado)`)
    }
    if (!texto(v.fonte) && texto(v.ano)) erro(rr, '"ano" preenchido sem "fonte"')
    // Marcadores de rascunho apareceriam para o visitante.
    for (const c of ['titulo', 'resumo', 'fonte', 'ano', 'link']) {
      if (/\b(TODO|FIXME)\b/.test(v[c] ?? '')) erro(rr, `"${c}" tem um marcador de rascunho (TODO); use "" em "fonte"/"ano" para dado não verificado`)
    }
    const linkOk = typeof v.link === 'string' && (v.link === '' || /^https:\/\/\S+$/.test(v.link))
    if (!linkOk) erro(rr, '"link" deve ser uma URL que começa com https:// (ou "" se não houver link)')
  }
  for (const c of Object.keys(cats)) {
    if (!usadas.has(c)) aviso(r, `categoria "${c}" não é usada por nenhuma região`)
  }
  const semFonte = Object.entries(regs).filter(([, v]) => v && !texto(v.fonte)).map(([s]) => s)
  const semAno = Object.entries(regs).filter(([, v]) => v && texto(v.fonte) && !texto(v.ano)).map(([s]) => s)
  if (semFonte.length) aviso(r, `fonte não verificada em: ${semFonte.join(', ')}`)
  if (semAno.length) aviso(r, `ano não verificado em: ${semAno.join(', ')}`)
  return texto(t.nome) ? t.nome : null
}

const pastas = readdirSync(RAIZ).filter((d) => statSync(join(RAIZ, d)).isDirectory())
const paises = pastas.map((id) => [id, validarPais(id)]).filter(([, p]) => p)
const padroes = paises.filter(([, p]) => p.padrao === true).map(([id]) => id)
if (padroes.length !== 1) erro('paises/', `exatamente um país deve ter "padrao": true (hoje: ${padroes.join(', ') || 'nenhum'})`)

for (const a of avisos) console.warn(`aviso: ${a}`)
if (erros.length) {
  console.error(`\n✗ ${erros.length} problema(s) encontrado(s):\n`)
  for (const e of erros) console.error(`  • ${e}`)
  console.error('\nVeja o formato esperado em CONTRIBUTING.md.')
  process.exit(1)
}
const totalTemas = paises.reduce((n, [, p]) => n + p.temas, 0)
console.log(`✓ ${paises.length} país(es) e ${totalTemas} tema(s) válidos.`)
