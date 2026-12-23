# 27 Brasis — o Brasil, estado por estado

No ar em https://27brasis.com.br

React + Vite + TypeScript. Requer Node 20.19+ (ou 22.12+).

    npm install
    npm run mapa   # opcional, recomendado: salva a malha do IBGE em public/
    npm run dev    # http://localhost:5173
    npm run build  # saída em dist/

Sem `npm run mapa`, o site busca a malha direto na API do IBGE. Se as duas
opções falharem, mostra um mapa esquemático (quadrados) com um aviso.

## Como adicionar um tema

1. Crie `src/data/meu-tema.json` neste formato, com as 27 UFs:

       {
         "categorias": { "a": { "rotulo": "Categoria A", "cor": "#b9d77a" } },
         "estados": {
           "AC": { "categoria": "a", "titulo": "...", "resumo": "...",
                   "fonte": "...", "ano": "2025", "link": "https://..." }
         }
       }

2. Em `src/data/temas.ts`, importe o arquivo e adicione uma linha em `TEMAS`:

       { id: 'meu-tema', nome: 'Nome no dropdown', ...meuTema },

Dropdown, cores, legenda, card e busca se atualizam sozinhos.

## Sobre os dados

- Exportações (2025): MDIC / Comex Stat por meio de compilação jornalística
  (Moon BH). Vale conferir no portal oficial.
- População: Censo 2022 (IBGE), números conferidos na lista da Wikipédia;
  São Paulo também na página do IBGE Cidades. Os links dos cards vão ao IBGE.
- Biomas: Mapa de Biomas IBGE/MMA de 2004. O IBGE revisou os limites depois,
  então os percentuais podem ter mudado.
