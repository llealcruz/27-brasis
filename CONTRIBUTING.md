# Como contribuir com o 27 Brasis

O 27 Brasis mostra um país no mapa, região por região, com temas como
"Prato típico" ou "Bioma predominante". Tudo o que aparece no site vem de
arquivos JSON na pasta [`paises/`](paises). Para contribuir, você só precisa
criar ou editar um desses arquivos. Não é preciso mexer no código.

Você pode:

- **[Adicionar um tema](#adicionar-um-tema)**: uma nova opção no seletor de tema;
- **[Corrigir um dado](#corrigir-um-dado)** de um tema que já existe;
- **[Adicionar um país](#adicionar-um-país)**: uma nova bandeira no seletor de país.

## Como funciona

1. Você faz as alterações num *fork* do repositório e abre um **Pull Request (PR)**.
2. Uma verificação automática (**Validar**) confere os arquivos. Se algo estiver
   errado, ela diz o arquivo e o problema, em português.
3. A Vercel publica uma **prévia** do site com a sua alteração e coloca o link
   nos comentários do PR. Abra o link e confira.
4. O mantenedor revisa o PR. Só depois que ele aprova e faz o *merge* a mudança
   vai para o ar em [27brasis.com.br](https://27brasis.com.br).

### Sem instalar nada (pelo navegador)

1. Abra a pasta onde o arquivo vai ficar, por exemplo
   [`paises/br/temas`](paises/br/temas).
2. Clique em **Add file → Create new file**, ou abra um arquivo e clique no
   lápis para editar. O GitHub cria o fork para você.
3. Cole o conteúdo, clique em **Commit changes…** e depois em **Propose changes**.
4. Na tela seguinte, clique em **Create pull request** e preencha o checklist.

### No seu computador

Requer Node 20.19+ (ou 22.12+).

```sh
npm install
npm run validar   # confere os JSON de paises/
npm run dev       # site em http://localhost:5173
```

---

## Adicionar um tema

Crie um arquivo em `paises/<país>/temas/`, por exemplo
`paises/br/temas/festas-tipicas.json`. O nome do arquivo usa só letras
minúsculas sem acento, números e hífen. O tema aparece sozinho no seletor.

```json
{
  "nome": "Festa típica de cada estado",
  "categorias": {
    "junina": { "rotulo": "Festa junina", "cor": "#f4c56a" },
    "religiosa": { "rotulo": "Festa religiosa", "cor": "#8fa9c9" },
    "todo": { "rotulo": "A confirmar", "cor": "#d9d7d0" }
  },
  "regioes": {
    "PA": {
      "categoria": "religiosa",
      "titulo": "Círio de Nazaré",
      "resumo": "Uma das maiores procissões católicas do mundo, em Belém, todo mês de outubro.",
      "fonte": "IPHAN",
      "ano": "2004",
      "link": "https://www.gov.br/iphan/..."
    }
  }
}
```

| Campo | O que é |
| --- | --- |
| `nome` | Texto do seletor de tema. |
| `ordem` | *(opcional)* Posição no seletor. Temas sem `ordem` vêm depois, em ordem alfabética. |
| `categorias` | As cores do mapa e da legenda. Cada categoria tem um `rotulo` (texto da legenda) e uma `cor` (`#rrggbb`). Prefira cores claras, que deixam a sigla legível. |
| `regioes` | Um item para **cada** região do país, com a sigla como chave (no Brasil, as 27 UFs: `AC`, `AL`, … `TO`). A lista de siglas está no `pais.json` do país. |
| `categoria` | Uma das chaves de `categorias`. |
| `titulo` | Frase curta, em destaque no card. |
| `resumo` | Uma ou duas frases de explicação. |
| `fonte` | Quem publicou o dado (ex.: "IBGE", "MDIC / Comex Stat"), ou `""` se ainda não foi verificada. |
| `ano` | Ano do dado ou da publicação, ou `""` se ainda não foi verificado. |
| `link` | Endereço `https://` da fonte, ou `""` se não houver. |

Não encontrou o dado de alguma região? Use uma categoria como "A confirmar", com
cor cinza. Se ainda não conseguiu confirmar a fonte, deixe `"fonte": ""` e
`"ano": ""`; se só o ano faltar, deixe apenas `"ano": ""`. O site mostra
"Fonte ainda não verificada" (ou "ano não verificado"), e o validador avisa para
que alguém complete depois. Não use marcadores como `TODO`: o validador recusa,
porque o visitante veria esse texto.

## Corrigir um dado

Edite o JSON do tema e, no PR, diga de onde vem a informação correta. Os
itens com `"fonte": ""` aparecem no site como "Fonte ainda não verificada" e
são um bom ponto de partida. Rode `npm run validar` para ver a lista.

## Adicionar um país

Crie a pasta `paises/<código>/`, usando o código ISO do país com duas letras
minúsculas (`pt`, `ar`, `us`…). Dentro dela ficam:

```
paises/pt/
  pais.json       ← configuração do país
  bandeira.svg    ← bandeira
  malha.geojson   ← desenho das regiões no mapa
  temas/          ← pelo menos um tema (veja acima)
```

### `pais.json`

```json
{
  "nome": "Portugal",
  "titulo": "18 Portugais",
  "descricao": "Portugal, distrito por distrito",
  "divisao": { "singular": "distrito", "plural": "distritos", "artigo": "um" },
  "malha": {
    "chave": "codigo",
    "projecao": "mercator",
    "creditos": "Malha: geoBoundaries (CC BY 4.0)."
  },
  "fundo": ["#86c25c 0%", "#43925a 52%", "#2a639f 82%", "#1d4a86 100%"],
  "regioes": [
    { "sigla": "LX", "nome": "Lisboa", "codigo": "11" },
    { "sigla": "PO", "nome": "Porto", "codigo": "13" }
  ]
}
```

| Campo | O que é |
| --- | --- |
| `nome` | Nome do país no seletor de bandeira. |
| `titulo` | Título grande no topo da página. |
| `descricao` | Complemento do título na aba do navegador. |
| `divisao` | Como chamar as regiões: aparece em "Buscar **distrito** ou sigla" e "toque em **um distrito**". `artigo` é `"um"` ou `"uma"`. |
| `malha.chave` | Nome da propriedade, dentro de cada *feature* do `malha.geojson`, que identifica a região. |
| `malha.projecao` | *(opcional)* `"mercator"` (padrão) ou `"plana"`. A plana só fica boa perto da linha do Equador. |
| `malha.url` | *(opcional)* Endereço reserva da malha, usado se o arquivo local falhar. |
| `malha.creditos` | Crédito da malha, mostrado no rodapé. |
| `fundo` | *(opcional)* Cores do fundo, do centro para as bordas, cada uma com sua posição. Sem este campo, o fundo é o do Brasil. Escolha cores que contrastem com as cores dos temas e deixem o título branco legível. |
| `textura` | *(opcional)* A textura sobre o centro do fundo: `"grama"` (padrão, Brasil), `"sol"` (raios de sol com brilho dourado, Argentina), `"azulejo"` (padrão de azulejo, Portugal), `"ondas"` (ondas seigaiha com um sol vermelho, Japão) ou `"nenhuma"`. |
| `regioes` | Todas as regiões: `sigla` (curta, aparece no mapa), `nome` e `codigo` (o valor de `malha.chave` daquela região no GeoJSON). Sem `codigo`, vale a própria sigla. |
| `encartes` | *(opcional)* Traz regiões distantes (ilhas) para perto do resto do país. Veja [Ilhas e regiões pequenas](#ilhas-e-regiões-pequenas). |
| `esquema` | *(opcional)* Posições `[coluna, linha]` de um mapa de quadrados, mostrado se a malha não carregar. |
| `padrao` | Só o Brasil tem `"padrao": true`: é o país que abre primeiro. |

### `bandeira.svg`

Use uma bandeira em SVG, de preferência na proporção 4:3. O projeto
[flag-icons](https://github.com/lipis/flag-icons/tree/main/flags/4x3)
(licença MIT) tem todas.

### `malha.geojson`

É um GeoJSON (`FeatureCollection`) com uma *feature* por região, em
coordenadas de latitude e longitude. Uma região pode ter mais de uma *feature*,
como no caso de ilhas.

- Fontes abertas: o órgão oficial de estatística do país,
  [geoBoundaries](https://www.geoboundaries.org) (CC BY 4.0) ou
  [Natural Earth](https://www.naturalearthdata.com) (domínio público), no nível
  *admin 1*.
- Simplifique a malha no [mapshaper.org](https://mapshaper.org): *Simplify*
  em ~5%, depois *Export* em GeoJSON. O arquivo deve ficar com menos de 1,5 MB
  (o do Brasil tem ~100 KB).
- Informe a fonte e a licença em `malha.creditos`.

### Ilhas e regiões pequenas

**Siglas e cliques são automáticos.** Quando a sigla não cabe dentro da
região, o site a coloca numa etiqueta ao lado, ligada por uma linha. Já um
arquipélago de ilhas miúdas ganha uma moldura em volta. Etiqueta e moldura são
clicáveis. Não é preciso configurar nada. As regiões em `encartes` (abaixo)
ganham moldura sempre, para ficar claro que estão fora de posição.

**Ilhas muito longe do continente:** use `encartes` no `pais.json`. Assim o
mapa não fica minúsculo para caber o oceano entre o continente e as ilhas. Para
cada região, pela `sigla`:

```json
"encartes": {
  "AÇORES": { "mover": [-11.75, 41.15], "escala": 0.45 },
  "MADEIRA": { "mover": [-11.2, 38.65], "escala": 0.95 }
}
```

- `mover`: para onde vai o centro da região, em `[longitude, latitude]`
  (longitude negativa = oeste; latitude negativa = sul). Escolha um ponto no mar
  perto do continente; dá para pegar as coordenadas clicando com o botão
  direito no Google Maps.
- `escala`: *(opcional)* `1` mantém o tamanho real e `0.5` deixa a região com a
  metade do tamanho.
- O `malha.geojson` continua sendo a malha oficial, sem edição. Avise no
  `malha.creditos` que as ilhas estão fora de posição e de escala, como faz
  Portugal.

---

## Boas práticas

- **Fonte em tudo.** Prefira fontes oficiais (órgãos de estatística, governos,
  universidades) ou imprensa conhecida. Wikipédia serve de ponto de partida,
  mas cite a fonte original que ela usa.
- **Textos curtos e neutros.** O card é pequeno: `titulo` com até ~60 caracteres
  e `resumo` com uma ou duas frases.
- **Um assunto por PR.** É mais fácil de revisar.
- O conteúdo é revisado antes de entrar. PRs com dados sem fonte, opiniões ou
  conteúdo ofensivo não são aceitos.
