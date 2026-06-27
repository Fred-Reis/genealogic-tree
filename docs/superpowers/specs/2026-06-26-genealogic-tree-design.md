# Design — Árvore Genealógica da Bíblia (v1)

**Data:** 2026-06-26
**Status:** aprovado
**Baseado em:** PRD.md v1 + sessão de brainstorming

---

## 1. O que estamos construindo

App web interativo que apresenta a genealogia bíblica de **Adão até Jesus** como mapa mental navegável. Diferencial: trata as duas genealogias divergentes de Jesus (Mateus × Lucas) como recurso de exploração — com posições do debate apresentadas de forma neutra e referenciada.

---

## 2. Stack (definitiva, não alterar)

- **Next.js 16 App Router + TypeScript** — framework único
- **Tailwind CSS v4 + shadcn/ui** — UI
- **@xyflow/react (React Flow v12)** — árvore, radial e comparação
- **@dagrejs/dagre** — layout em camadas da árvore vertical
- **lucide-react** — ícones
- **Oxlint** — linter (substitui ESLint padrão do scaffold)
- **Deploy: Vercel**

---

## 3. Princípio de arquitetura

**Uma fonte da verdade, várias lentes.**

`data/genealogia.json` é o único dado. Cada visualização é um adaptador puro que transforma esse JSON em nós/arestas ou linhas. Nenhuma lógica de view entra no dado; nenhum dado é duplicado entre views.

Estado compartilhado por todas as lentes em `components/genealogy-app.tsx` ("use client"):

```
view | pessoaSelecionada | foco | colapsados | filtroLinha | busca | mostrarOpcionais
```

---

## 4. Tradução canônica

**ARA — Almeida Revista e Atualizada.**

- Nomes na forma mais aportuguesada (Arfaxade, Salatiel, Zorobabel…).
- ID exato da tradução no catálogo HelloAO: **verificar e fixar na primeira sprint de implementação** antes de usar em produção.
- API primária: `bible.helloao.org` (sem chave). Alternativa: `bible-api.com` (CORS, 15 req/30s).
- v2: usuário poderá escolher tradução.

---

## 5. Escopo de conteúdo (v1)

### Linhas modeladas

| Tag | Conteúdo |
|---|---|
| `tronco` | Adão → Davi (linha única) |
| `mateus` | Davi → Jesus via Salomão (Mt 1:6–16) |
| `lucas` | Davi → Jesus via Natã (Lc 3:23–31) |
| `galho-ismael` | Ismael + **12 filhos diretos** (Gn 25:12-18) |
| `tribos` | **11 filhos diretos** de Jacó além de Judá |

Expansão para netos e 1 Crônicas: v2.

### Pontos sensíveis (obrigatoriamente modelados)

1. **Cainã da Septuaginta** (Lc 3:36) — `opcional: true`, `id: "caina-lxx"`, nota explicando distinção do Cainã de Gn 5.
2. **Bifurcação em Davi** — filhos `salomao` (mateus) e `nata` (lucas).
3. **Salatiel e Zorobabel compartilhados** — pais distintos por fonte (`paiPorFonte`), filhos distintos após (Abiúde × Resa). É convergência → divergência: manter como feature.
4. **Pai de José** — `paiPorFonte: { mateus: "jaco", lucas: "heli" }`, `controversia: "pai-de-jose"`.
5. **Omissões de Mateus** (Acazias, Joás, Amazias) — registrar em `nota`, não corrigir.

---

## 6. Modelo de dados

```ts
type Linha = "tronco" | "mateus" | "lucas" | "galho-ismael" | "tribos";

type Pessoa = {
  id: string;
  nome: string;
  nomeAlt?: string[];
  pai?: string | null;
  paiPorFonte?: { mateus?: string; lucas?: string };
  mae?: string | null;
  conjuges?: string[];
  linhas: Linha[];
  geracao: number;
  opcional?: boolean;
  controversia?: string | null;
  ref: string[];
  nota?: string;
};
```

**Invariantes:**
- `id` único e imutável (quebrar um id quebra URL e estado).
- Todo nó tem ≥ 1 `ref` no formato `LIVRO.cap.versículo` (ex.: `GEN.5.3`).
- Texto do versículo nunca entra no JSON.

---

## 7. Estrutura de pastas

```
app/
  layout.tsx
  page.tsx              # monta o app cliente
  globals.css           # tokens de cor por linha
components/
  genealogy-app.tsx     # "use client": estado + orquestração
  view-switcher.tsx
  tree-view.tsx         # React Flow + dagre
  radial-view.tsx       # React Flow + layout polar customizado
  comparison-view.tsx   # colunas Mateus × Lucas
  table-view.tsx        # lista pesquisável (shadcn table/input)
  person-node.tsx       # nó custom do React Flow
  person-panel.tsx      # detalhe + texto de versículo sob demanda
  controversy-panel.tsx # posições do debate, neutro, com fontes
  ui/                   # primitivos shadcn
lib/
  types.ts
  data.ts               # load JSON, ancestrais(), descendentes(), buscar()
  graph.ts              # nós/arestas, layout dagre, layout radial
  bible-api.ts          # fetch + cache de versículos
  utils.ts              # cn()
data/
  genealogia.json
docs/
  fontes-controversia.md
```

---

## 8. Visualizações

### 8.1 Árvore vertical
- Adão no topo, Jesus na base; dagre top-down.
- Bifurcações visíveis (Davi → Salomão/Natã; Abraão → Isaque/Ismael).
- Pan/zoom + minimapa.
- **Risco:** múltiplos pais (Salatiel, José) podem gerar cruzamentos de aresta no dagre. Mitigação: testar cedo; se ilegível, representar aresta secundária como tracejada com label "por Lucas/Mateus".

### 8.2 Comparação Mateus × Lucas
- Duas colunas sempre visíveis lado a lado (sem toggle).
- Mateus = cor lápis-lazúli; Lucas = cor vermelhão/rubrica.
- **Nós compartilhados** (Davi, Salatiel, Zorobabel, José, Jesus): **duplicados em cada coluna** com borda especial + ícone `link-2` (lucide) + **linha-ponte tracejada horizontal** entre os dois nós com label "mesmo indivíduo".
- Clique em nó compartilhado abre o painel de controvérsia.

### 8.3 Radial / sunburst
- Adão no centro, gerações em anéis concêntricos.
- Layout polar customizado (posições calculadas manualmente, passadas ao React Flow).
- Ideal para exibir galho-ismael e tribos em leque.
- Colapsar/expandir galhos a partir de qualquer nó.

### 8.4 Tabela / busca
- Lista indexada por `nome`, filtrável por `linha`, livro e era.
- Fallback acessível: funciona sem WebGL/SVG; principal visualização em mobile.
- shadcn `Table` + `Input`.

### Modos transversais (todas as lentes)
- **Foco/caminho:** clicar numa pessoa acende o caminho Adão→pessoa; o resto esmaece.
- **Colapsar galhos:** dobrar/desdobrar ramos para limpar a tela (estado em memória, não na URL).

---

## 9. Funcionalidades transversais

### Busca global
- Busca por `nome` e `nomeAlt`.
- Se o resultado for um nó `opcional: true` e `mostrarOpcionais` estiver `false`: liga o toggle automaticamente e exibe o nó.

### Deep-linking (query params)
- Formato: `?view=tree&pessoa=jose&foco=true`
- Sem `localStorage` / `sessionStorage` — estado em React; compartilhamento via URL.
- Estado de colapso **não** vai na URL (muito verboso; resetar ao compartilhar é comportamento aceitável).

### Layout responsivo
- **Mobile (< 768px):** tabela como visualização padrão; grafos acessíveis mas secundários — pan/zoom via touch.
- **Desktop:** qualquer das quatro lentes.

### Painel de pessoa
- Nome(s), pais, cônjuges, mãe, linhas, referências.
- Botão "Ver versículo" → busca sob demanda via API → skeleton enquanto carrega → texto ou mensagem de erro.

### Painel de controvérsia
- Posições: Maria × José; levirato (Júlio Africano/Eusébio); argumento gramatical; visão crítica/acadêmica.
- Apresentado como "interpretações", nunca como voz do app.
- Links para fontes (ver `docs/fontes-controversia.md`).

### Estados de versículo
- **Loading:** skeleton de 2 linhas.
- **Erro (ambas APIs falharam):** mensagem temática — "Este versículo não foi encontrado nos nossos pergaminhos. Tente novamente." + botão de retry.

### Toggle "nós opcionais"
- Controla exibição de nós com `opcional: true` (ex.: Cainã LXX).
- Ligado automaticamente quando uma busca retorna nó opcional.

---

## 10. API de versículos

```ts
// lib/bible-api.ts
// Cache em memória (Map<ref, texto>) — sem localStorage.
// Fetch sob clique apenas. Nunca no carregamento.
// Primária: bible.helloao.org (sem chave, SDK TS disponível)
// Alternativa: bible-api.com (CORS, 15 req/30s)
// ID da tradução ARA: verificar no catálogo antes de fixar.
```

---

## 11. Tokens de cor (globals.css)

```css
--color-tronco:       /* ouro */
--color-mateus:       /* lápis-lazúli */
--color-lucas:        /* vermelhão/rubrica */
--color-galho-ismael: /* verdete */
--color-tribos:       /* tom neutro */
```

Componentes usam as variáveis CSS — nunca valores hardcoded.

---

## 12. Acessibilidade

- Navegação por teclado em todos os controles.
- Foco visível.
- `prefers-reduced-motion`: desabilitar animações de transição de lente e de foco/caminho.
- Tabela como alternativa acessível às lentes gráficas.
- Lighthouse acessibilidade ≥ 90.

---

## 13. Fora do escopo (v1)

- Páginas SSR/OG por pessoa (`/pessoa/[id]`) — deep-link via query param é suficiente para v1.
- Estrutura i18n preparada para inglês — refatora quando chegar a necessidade real.
- Toda a Tabela das Nações (Gênesis 10).
- Genealogias tribais além dos filhos diretos de Jacó.
- Netos de Ismael.
- Linha do tempo cronológica (5ª lente).
- Múltiplas traduções (v2).
- Contas de usuário, edição colaborativa.

---

## 14. Critérios de aceitação (v1)

1. Buscar qualquer pessoa do dataset e ver o caminho destacado em ≤ 2 cliques.
2. Alternar entre as quatro lentes sem recarregar nem perder seleção.
3. Abrir o painel de controvérsia em José, Davi (fork) e Salatiel/Zorobabel e ler posições com fontes.
4. Cada pessoa exibe referência e busca o versículo correto via API (ARA).
5. Buscar "Cainã" com toggle desligado → toggle liga automaticamente → nó exibido.
6. URL com `?pessoa=jose` carrega app com José selecionado diretamente.
7. Lighthouse acessibilidade ≥ 90; sem erros de hidratação.
8. Layout responsivo funcional em 375px (mobile) e 1280px (desktop).
