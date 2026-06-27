# CLAUDE.md

Contexto e regras para trabalhar neste repositório. Leia antes de editar.

## O que é

App web que mostra a genealogia bíblica de **Adão a Jesus** como mapa mental navegável, com quatro visualizações, busca, foco de linhagem e tratamento **neutro** das duas genealogias divergentes de Jesus (Mateus × Lucas). Spec completa em `PRD.md`.

## Stack

- **Next.js (App Router) + TypeScript** — framework único (NÃO usar Vite junto).
- **Tailwind CSS + shadcn/ui** — UI.
- **@xyflow/react** (React Flow v12) — árvore, radial e comparação.
- **@dagrejs/dagre** — layout em camadas da árvore vertical.
- **lucide-react** — ícones.
- Deploy na **Vercel**.

## Comandos

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # build de produção
npm run lint     # lint
```

## Princípio de arquitetura (não violar)

**Uma fonte da verdade, várias lentes.** `data/genealogia.json` é o único dado. Cada visualização é um adaptador puro que transforma esse JSON em nós/arestas ou linhas. Não duplicar dados entre views; não embutir lógica de uma view dentro do dado.

Estado compartilhado por todas as lentes (em um provider/cliente único): `view` ativa, `pessoaSelecionada`, `foco` (caminho aceso), `colapsados`, `filtroLinha`, `busca`, `mostrarOpcionais`.

## Estrutura de pastas (alvo)

```
app/
  layout.tsx
  page.tsx              # monta o app cliente
  globals.css
components/
  genealogy-app.tsx     # "use client": estado + orquestração
  view-switcher.tsx
  tree-view.tsx         # React Flow + dagre
  radial-view.tsx       # React Flow + layout polar próprio
  comparison-view.tsx   # colunas Mateus × Lucas
  table-view.tsx        # lista pesquisável (shadcn table/input)
  person-node.tsx       # nó custom do React Flow
  person-panel.tsx      # detalhe + texto de versículo (API)
  controversy-panel.tsx # divergências, neutro, com fontes
  ui/                   # primitivos shadcn
lib/
  types.ts              # tipos do modelo de dados
  data.ts               # carregar JSON, ancestrais(), descendentes(), buscar()
  graph.ts              # nós/arestas, layout dagre, layout radial
  bible-api.ts          # busca de versículo (HelloAO; cache)
  utils.ts              # cn()
data/
  genealogia.json       # FONTE DA VERDADE
docs/
  fontes-controversia.md
```

## Modelo de dados

Tipo de cada pessoa (ver `lib/types.ts`):

```ts
type Pessoa = {
  id: string;                 // slug único e imutável
  nome: string;
  nomeAlt?: string[];
  pai?: string | null;        // pai primário (grafo)
  paiPorFonte?: { mateus?: string; lucas?: string };
  mae?: string | null;
  conjuges?: string[];
  linhas: Linha[];            // "tronco" | "mateus" | "lucas" | "galho-ismael" | "tribos"
  geracao: number;            // profundidade desde Adão
  opcional?: boolean;         // ex.: Cainã (Septuaginta) — exibir por toggle
  controversia?: string | null;
  ref: string[];              // "GEN.5.1", "MAT.1.2" ...
  nota?: string;
};
```

**Invariantes (validar sempre):**
- `id` único; nunca renomear um `id` existente (quebra URL/estado).
- Todo nó tem ≥ 1 `ref`.
- Texto de versículo **não** vai no JSON — vem da API a partir de `ref`.

## Regras de domínio (as armadilhas — leia com atenção)

1. **Trecho Adão → Davi é linha única** (`tronco`). Não bifurcar aqui.
2. **Bifurcação em Davi:** filhos `salomao` (`mateus`) e `nata` (`lucas`).
3. **Salatiel e Zorobabel são compartilhados** pelas duas linhas, com pais diferentes (Mateus: Jeconias; Lucas: Neri) e filhos diferentes (Mateus: Abiúde; Lucas: Resa). Modelar com `paiPorFonte` e múltiplas arestas. É convergência → divergência: preservar isso, é uma feature.
4. **José tem dois pais por fonte:** Jacó (Mateus) e Heli (Lucas) via `paiPorFonte`. `controversia: "pai-de-jose"`.
5. **Cainã da Septuaginta** (Lucas 3:36, ausente em Gn 11): `opcional: true`. Não é o mesmo "Cainã" de Gênesis 5 — usar `id` distinto e `nota` explicando.
6. **Omissões de Mateus** (Acazias, Joás, Amazias no esquema 14×14×14): registrar em `nota`, não "corrigir" o texto.
7. **DAG, não árvore pura:** nós com múltiplos pais existem (Salatiel, José). Testar o dagre para arestas legíveis.

## Conteúdo e tom (importante)

- **Idioma: português.** Toda a copy de interface em PT, sentence case, verbos diretos.
- **Neutralidade na controvérsia:** o app **não toma partido** teológico. O painel de divergência apresenta posições como interpretações de terceiros, com fontes — nunca como a voz do produto.
- **Citar referências:** toda afirmação genealógica deve ser rastreável a uma `ref`.
- **Acurácia de transliteração:** nomes (sobretudo na linha de Lucas) variam por tradução; ao adicionar/editar nós, alinhar à Almeida e marcar como revisado.

## Convenções de código

- TypeScript estrito; tipar pelos tipos de `lib/types.ts`.
- Componentes de view são **puros sobre o dado** + estado compartilhado via props/contexto.
- React Flow só roda no cliente — componentes de grafo levam `"use client"`.
- **Componentização:** extrair componente sempre que algo for reutilizado em 2 ou mais lugares. `ui/` (shadcn) é a camada de átomos — não criar pasta atomic design separada; o shadcn já resolve essa camada. Exemplos obrigatórios: `person-node` (compartilhado por árvore, radial e comparação), badges de linha, seções de referência do painel.
- Cores de linha vêm de tokens CSS (definidos em `globals.css`), não hardcoded por componente:
  - `tronco` = ouro · `mateus` = lápis-lazúli · `lucas` = vermelhão/rubrica · `galho-ismael` = verdete · `tribos` = tom neutro.
- **Sem `localStorage`/`sessionStorage`** para estado essencial (problemas em sandbox/SSR); usar estado React e, para compartilhar, a URL.
- `lib/bible-api.ts` deve **cachear** respostas e só buscar sob clique (respeitar limites da API).

## Não fazer

- Não introduzir Vite, Pages Router, nem outro framework de grafo além do React Flow sem combinar.
- Não embutir texto de versículo no dataset.
- Não editorializar teologia na interface.
- Não quebrar `id`s existentes.
- Não buscar texto de versículo em massa no carregamento.

## Fonte de dados (runtime)

Texto de versículo: **HelloAO Free Use Bible API** (`bible.helloao.org`, sem chave) como primária; `bible-api.com` como alternativa (CORS, 15 req/30s). Confirmar o ID da tradução PT (Almeida) no catálogo antes de fixar.
