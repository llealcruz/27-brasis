# 27 Brasis — o Brasil, estado por estado

No ar em https://27brasis.com.br

Um mapa interativo, região por região, com temas como exportações, pratos
típicos e biomas. O Brasil é o país padrão, e outros países podem ser
adicionados pela comunidade.

**Quer contribuir com um tema, uma correção ou um país?** Veja o
[guia de contribuição](CONTRIBUTING.md). Não é preciso programar.

## Estrutura

```
paises/<código>/        um país (br = Brasil)
  pais.json             título, regiões, malha, cores do fundo
  bandeira.svg
  malha.geojson         desenho das regiões
  temas/*.json          cada arquivo é uma opção do seletor de tema
scripts/validar.mjs     confere os JSON (roda em todo PR e no build)
src/                    o site (React + Vite + TypeScript)
```

O site descobre sozinho os países e temas em `paises/`. Os temas de um país só
são baixados quando ele é aberto. Para abrir outro país direto pelo link, use
`?pais=<código>`.

## Rodar localmente

Requer Node 20.19+ (ou 22.12+).

    npm install
    npm run dev      # http://localhost:5173
    npm run validar  # confere os JSON de paises/
    npm run build    # valida e gera dist/
    npm run mapa     # baixa de novo a malha do IBGE para paises/br/

Se `malha.geojson` não carregar, o site tenta `malha.url` do `pais.json`. Se
essa também falhar, mostra um mapa esquemático de quadrados, com um aviso.

## Sobre os dados do Brasil

- Malha territorial: IBGE (API de malhas, qualidade mínima, por UF).
- Exportações (2025): MDIC / Comex Stat, por meio de compilação jornalística
  (Moon BH). Pernambuco e Distrito Federal foram consultados direto na API do
  Comex Stat (exportações de 2025 por posição SH4), que também confirmou São
  Paulo.
- População: Censo 2022 (IBGE), com números conferidos na lista da Wikipédia.
  São Paulo foi conferido também no IBGE Cidades. Os links dos cards levam ao IBGE.
- Biomas: Mapa de Biomas IBGE/MMA de 2004. O IBGE revisou os limites depois,
  então os percentuais podem ter mudado.
- Festas populares: 12 estados usam celebrações e expressões registradas como
  Patrimônio Cultural do Brasil pelo IPHAN (plataforma Bem Brasileiro), com o
  ano do registro. Os outros 15 usam fontes oficiais estaduais ou municipais,
  como leis, agências de notícias dos governos e prefeituras. O ano é o da
  página citada.

## Sobre os dados da Argentina

- Malha territorial: Instituto Geográfico Nacional (IGN), camada de províncias
  (licença Creative Commons Atribuição), recortada no continente, na Terra do
  Fogo e nas Malvinas e simplificada com o mapshaper. As siglas (CABA, CBA,
  MZA…) são as abreviações de uso comum, e `codigo` é o código de província do
  INDEC.
- População: INDEC, Censo Nacional 2022, resultados definitivos.
- Patrimônio: Lista do Patrimônio Mundial da UNESCO. Nas províncias sem
  patrimônio próprio, o mapa mostra um parque nacional da APN.
- Regiões: divisão estatística do INDEC (Anuario Estadístico 2019).
- Comida típica: seção "¿Qué comer?" do portal oficial de turismo
  (argentina.gob.ar, Viajá por Argentina), que lista produtos e pratos típicos
  e as províncias de cada um. Escolhemos uma comida por província, de
  preferência uma que a fonte associa só àquela província. Santa Cruz vem da
  página "Degustar platos típicos de Santa Cruz", do mesmo portal.
- Festas populares: o calendário oficial "Fiestas y eventos de Argentina", do
  portal de turismo argentina.gob.ar, com uma Fiesta Nacional ou um festival
  por província. O ano é o da edição que está no calendário. Quando a província
  ou a cidade tem uma página oficial da festa, o card leva a ela. Nos outros
  casos, leva ao calendário.

## Sobre os dados de Portugal

- Malha: distritos e regiões autónomas da DGT (Direção-Geral do Território),
  obtidos via geoBoundaries sob a licença ODbL 1.0. O arquivo derivado
  `paises/pt/malha.geojson` continua sob a ODbL. Foi simplificado com o
  mapshaper, sem as Ilhas Selvagens. No site, os Açores e a Madeira são
  reposicionados e reduzidos pelos `encartes` do `pais.json`, como nos mapas
  portugueses: não aparecem na posição nem na escala reais.
- População: INE, Censos 2021 (soma dos concelhos de cada distrito; o total dá
  os 10.343.066 habitantes do país).
- Patrimônio: Lista do Patrimônio Mundial da UNESCO. Nos distritos sem
  patrimônio próprio, o mapa mostra uma área protegida da Rede Nacional de
  Áreas Protegidas (ICNF).
- Produtos: um produto DOP ou IGP por distrito, com o ano de registro no
  eAmbrosia, o registro de indicações geográficas da Comissão Europeia.
- Prato típico: um prato cozinhado por distrito. Ficam de fora os produtos
  do tema de produtos, como queijos, doces e vinhos. As fontes são oficiais:
  câmaras municipais, entidades regionais de turismo (Turismo Centro de
  Portugal, Turismo do Algarve, Visit Lisboa, Visit Azores, Visit Madeira), o
  catálogo de Produtos Tradicionais Portugueses da DGADR e a Comissão
  Europeia, no caso das Especialidades Tradicionais Garantidas. Quatro
  distritos ficaram sem ano, porque as páginas oficiais deles não mostram data.
- Festas populares: uma festa por distrito. Sempre que existe, a fonte é o
  registro oficial de património imaterial: o Inventário Nacional do
  Património Cultural Imaterial (8 festas, com o ano da inscrição) ou a UNESCO
  (Podence e Campo Maior). Nos outros distritos, as fontes são câmaras
  municipais, o Santuário de Fátima, a EGEAC (Festas de Lisboa) e os governos
  dos Açores e da Madeira.

## Sobre os dados do Japão

- Malha: províncias do OpenStreetMap, obtidas via geoBoundaries sob a licença
  ODbL 1.0. O arquivo derivado `paises/jp/malha.geojson` continua sob a ODbL.
  Foi simplificado com o mapshaper, sem as ilhas remotas de Tóquio (Ogasawara,
  Minamitorishima, Okinotorishima) e as ilhas Daito (Okinawa). No site, Okinawa
  é reposicionada e reduzida pelos `encartes` do `pais.json`. As siglas de três
  letras são abreviações dos nomes, e `codigo` é o código ISO 3166-2:JP.
- População: Statistics Bureau of Japan, Censo 2020, resultados finais (o total
  dá os 126.146.099 habitantes do país). O Censo 2025 ainda é preliminar.
- Patrimônio: Lista do Patrimônio Mundial da UNESCO. Nas províncias sem
  patrimônio próprio, o mapa mostra um parque nacional ou, onde não há, um parque
  quase-nacional (Ministério do Meio Ambiente do Japão).
- Produtos: um produto por província do registro de Indicação Geográfica do
  Ministério da Agricultura do Japão (MAFF), com o número e o ano do registro.
  Saitama, Chiba e Kanagawa ainda não têm produto registrado.
- Prato típico: um prato por província, escolhido entre os "100 pratos
  regionais selecionados" (農山漁村の郷土料理百選) que o MAFF escolheu em 2007.
  O link leva à página do prato no banco "Our Regional Cuisines" (うちの郷土料理)
  do MAFF, em inglês quando existe e em japonês nos demais casos. Quando um prato da seleção já
  estava no tema de produtos (Inaniwa udon, shijimi, Miwa somen, fugu de
  Shimonoseki) ou não tinha página no banco, usamos o outro prato da seleção.
- Festivais: um festival por província. A fonte principal é o JNTO
  (Organização Nacional de Turismo do Japão), com páginas também em português.
  O ano é o da última atualização da página no sitemap do JNTO. Onde o JNTO não
  tem página, usamos a UNESCO (festivais de carros alegóricos inscritos em
  2016 e Mibu no Hana Taue em 2011) ou os sites oficiais de turismo da
  província e da cidade.
