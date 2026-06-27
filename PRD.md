# PRD — Árvore Genealógica da Bíblia (Adão → Jesus)

**Status:** rascunho v1 · **Última atualização:** 26/06/2026
**Stack:** Next.js · Tailwind · shadcn/ui · React Flow (@xyflow/react) · Vercel

---

## 1. Visão geral

Uma aplicação web interativa que apresenta a genealogia bíblica de **Adão até Jesus** como um "mapa mental" navegável. O usuário pode pesquisar pessoas, filtrar linhagens, **focar uma linha** (que acende enquanto o resto esmaece), **colapsar galhos** laterais e alternar entre **quatro visualizações** do mesmo dado.

O diferencial do produto não é só "desenhar uma árvore": é tratar com honestidade as **duas genealogias divergentes** de Jesus (Mateus e Lucas) como um recurso de exploração — apresentando as posições do debate de forma neutra, com fontes.

### Princípio central de arquitetura

> **Uma única fonte da verdade (um dataset JSON curado), várias lentes.**
> Cada visualização é um adaptador que lê os mesmos nós e arestas. Não se duplica dado; troca-se a forma de desenhar.

---

## 2. Objetivos e não-objetivos

### Objetivos
- Permitir explorar visualmente a linhagem Adão → Jesus, com ramificações.
- Buscar qualquer pessoa e ver seu caminho na linhagem destacado.
- Comparar lado a lado as genealogias de Mateus e Lucas.
- Para cada pessoa, mostrar referências bíblicas e (sob demanda) o texto do versículo.
- Apresentar pontos de controvérsia de forma **neutra e referenciada**.

### Não-objetivos (v1)
- Não toma posição teológica sobre qual genealogia é "correta".
- Não inclui toda a Tabela das Nações (Gênesis 10) nem genealogias não ligadas à linha messiânica (pode vir depois).
- Não é um leitor bíblico completo; o texto de versículo é um recurso de apoio, buscado via API.
- Sem contas de usuário, sem edição colaborativa no v1.

---

## 3. Público-alvo e casos de uso

**Público:** estudantes da Bíblia, professores de EBD, curiosos, criadores de conteúdo religioso.

**Casos de uso:**
1. "Quero ver, de relance, como Jesus se liga a Davi e a Abraão."
2. "Onde Mateus e Lucas concordam e onde divergem?"
3. "Quem foi o pai de José — e por que há duas respostas?"
4. "Mostre o galho de Ismael e como ele se separa da linha de Isaque."
5. "Procurar 'Boaz' e ver onde ele entra na linhagem."

---

## 4. Escopo de conteúdo

### Linhas modeladas (campo `linhas` no dado)
- `tronco` — Adão → Davi (linha única; Gênesis 5, 11, 1 Crônicas, Mateus, Lucas concordam neste trecho).
- `mateus` — Davi → Jesus pela linha de **Salomão** (Mateus 1:6–16).
- `lucas` — Davi → Jesus pela linha de **Natã** (Lucas 3:23–31, ordem invertida para descendente).
- `galho-ismael` — Ismael e descendentes (ramo não-messiânico; Gênesis 16, 25).
- `tribos` — os doze filhos de Jacó (Judá já faz parte do `tronco`).

### Pontos sensíveis do conteúdo (devem ser modelados explicitamente)
- **Cainã (Lucas/Septuaginta):** Lucas 3:36 insere um Cainã entre Arfaxade e Salá que **não aparece em Gênesis 11** no Texto Massorético. Modelar como nó **opcional** (`opcional: true`), exibível por toggle.
- **Bifurcação em Davi:** a árvore abre em duas pontas (Salomão / Natã).
- **Convergência intermediária:** **Salatiel e Zorobabel** aparecem nas duas listas — mas com pais diferentes (Mateus: Jeconias; Lucas: Neri) e filhos diferentes depois (Mateus: Abiúde; Lucas: Resa). Modelar com múltiplos pais por fonte.
- **Pai de José:** Jacó (Mateus 1:16) vs. Heli (Lucas 3:23). Modelar com `paiPorFonte`.
- **Omissões de Mateus:** o esquema 14×14×14 omite Acazias, Joás e Amazias (recurso mnemônico/teológico, não erro). Registrar em nota.

---

## 5. O problema das duas genealogias (decisão de produto)

De Davi a Jesus, as listas de Mateus e Lucas são quase totalmente diferentes (os únicos nomes em comum são Salatiel e Zorobabel) e discordam sobre o pai de José. Isso **não** é diferença de tradução — está no grego original.

**Decisão:** o app **não escolhe um lado**. Em nós marcados com `controversia`, um painel "Sobre esta divergência" apresenta as principais posições de forma neutra, com links para fontes:

- **Maria vs. José:** Mateus = linha de José; Lucas = linha de Maria.
- **Legal vs. biológica (levirato):** atribuída a Júlio Africano/Eusébio.
- **Argumento gramatical:** "como se cuidava" (Lucas 3:23) aplicado à genealogia inteira.
- **Visão crítica/acadêmica:** as harmonizações são *post-hoc*; pode haver contradição real.

O painel deve deixar claro que são **interpretações**, não a voz do app.

---

## 6. Modelo de dados (fonte da verdade)

`data/genealogia.json` é um array de pessoas. Forma de cada nó:

```json
{
  "id": "jose",
  "nome": "José",
  "nomeAlt": [],
  "pai": "jaco",
  "paiPorFonte": { "mateus": "jaco", "lucas": "heli" },
  "mae": null,
  "conjuges": [],
  "linhas": ["mateus", "lucas"],
  "geracao": 58,
  "opcional": false,
  "controversia": "pai-de-jose",
  "ref": ["MAT.1.16", "LUK.3.23"],
  "nota": "Mateus dá Jacó como pai; Lucas dá Heli."
}
```

| Campo | Tipo | Uso |
|---|---|---|
| `id` | string | identificador estável (slug) |
| `nome` | string | nome exibido |
| `nomeAlt` | string[] | nomes alternativos (Abrão→Abraão, Jacó→Israel) |
| `pai` | string\|null | pai primário (para o grafo) |
| `paiPorFonte` | objeto | pais distintos por fonte (controvérsias) |
| `mae` | string\|null | mãe (Tamar, Rute, Bate-Seba…) |
| `conjuges` | string[] | cônjuges (Sara, Hagar, Quetura…) |
| `linhas` | string[] | tags de linhagem (filtro/destaque) |
| `geracao` | number | profundidade desde Adão (layout/ordem) |
| `opcional` | bool | nós exibíveis por toggle (ex.: Cainã LXX) |
| `controversia` | string\|null | chave que liga ao painel de divergência |
| `ref` | string[] | referências (formato `LIVRO.cap.versículo`) |
| `nota` | string | texto curto para o painel de detalhe |

**Invariantes:**
- Todo nó tem ao menos uma `ref`.
- `id` é único e imutável (URLs e estado dependem dele).
- O texto do versículo **nunca** é embutido no JSON — é buscado via API a partir de `ref`.

---

## 7. Fontes de dados e APIs

### Texto bíblico (sob demanda, ao clicar numa pessoa)
- **Primária — HelloAO / Free Use Bible API** (`bible.helloao.org`): sem chave, sem limite, SDK em JS/TS, traduções de domínio público.
- **Alternativa — bible-api.com:** sem auth, CORS, limite de 15 req/30s (bom para protótipo). Tem Almeida em português.
- **Opcional — API.Bible (scripture.api.bible):** maior catálogo PT; exige chave; uso não-comercial gratuito.

> Regra: o app só busca texto **sob clique**, com cache, para respeitar limites. Tradução padrão em português (ex.: Almeida); o ID exato da tradução deve ser confirmado no catálogo da API escolhida.

### Curadoria da genealogia (referência humana, não runtime)
- Viz.Bible (pessoas + relações familiares + marcação da genealogia de Jesus).
- GitHub `BradyStephenson/bible-data` (datasets estruturados, contagem de gerações).
- Wikipédia "Genealogy of Jesus" / "Genealogies in the Bible" (tabela comparativa).

### Fontes do debate Mateus×Lucas (para o painel de controvérsia)
Harmonizadoras e críticas, em PT e EN — ver lista em `docs/fontes-controversia.md` (a criar). Inclui Gospel Coalition, GotQuestions (PT), Catholic Answers, Answers in Genesis, staseos.net, Fábrica EBD, Logos Apologética.

---

## 8. Visualizações (requisitos por lente)

Todas leem o mesmo dataset e compartilham estado (seleção, foco, colapso, filtro de linha).

### 8.1 Árvore vertical (tronco)
- Adão no topo, Jesus na base; layout em camadas (top-down) com **dagre**.
- Bifurcações desenhadas (Davi → Salomão/Natã; Abraão → Isaque/Ismael).
- Pan/zoom, minimapa.

### 8.2 Comparação Mateus × Lucas
- Duas colunas de Davi a Jesus (Mateus = lápis-lazúli; Lucas = vermelhão/rubrica).
- **Nós compartilhados destacados** (Davi no topo, Salatiel/Zorobabel no meio, José/Jesus na base), mostrando convergência → divergência → convergência.
- Clique num nó compartilhado abre o painel de controvérsia.

### 8.3 Radial / sunburst
- Adão no centro, gerações em anéis.
- Ideal para **ramificações** (Ismael, doze tribos) abrindo em leque.
- Colapsar/expandir galhos a partir de qualquer nó.

### 8.4 Tabela / busca
- Lista indexada, pesquisável e filtrável por `linha`, livro e era.
- A camada mais acessível e rápida; serve de fallback sem WebGL/SVG pesado.

### Modos transversais (embutidos em todas as lentes)
- **Foco / caminho:** clicar numa pessoa acende o caminho Adão→pessoa; o resto esmaece. (Este é o "escolher uma linha e marcar" do conceito original.)
- **Colapsar galhos:** dobrar/desdobrar ramos para limpar a tela.

---

## 9. Funcionalidades transversais

- **Busca global** (por nome e nomes alternativos), com salto/realce do resultado.
- **Filtro por linha** (`tronco`, `mateus`, `lucas`, `galho-ismael`, `tribos`).
- **Painel de pessoa:** nome(s), pais, cônjuges, mãe, linhas, referências e — sob demanda — texto do versículo via API.
- **Painel de controvérsia:** posições do debate, neutras, com fontes.
- **Toggle "nós opcionais"** (ex.: Cainã da Septuaginta).
- **Deep-linking:** estado relevante (pessoa selecionada, view, foco) refletido na URL para compartilhar.

---

## 10. Requisitos não-funcionais

- **Stack:** Next.js (App Router) puro, TypeScript, Tailwind, shadcn/ui, @xyflow/react, @dagrejs/dagre. Deploy na Vercel.
- **Desempenho:** dataset estático carregado no cliente; alvo de interação fluida com algumas centenas de nós.
- **Acessibilidade:** navegação por teclado, foco visível, `prefers-reduced-motion` respeitado, tabela como alternativa acessível às lentes gráficas.
- **i18n:** português como idioma primário; estrutura preparada para inglês depois.
- **SEO/compartilhamento:** páginas por pessoa renderizáveis com metadados (Open Graph).
- **Sem `localStorage` em componentes que possam rodar em sandbox**; estado em React.

---

## 11. Roadmap

**v1 (escopo deste PRD)**
- Dataset semente: tronco completo, forks Mateus/Lucas, galho de Ismael, doze tribos, campos de controvérsia.
- Quatro visualizações + foco/caminho + colapsar.
- Painéis de pessoa e de controvérsia; busca e filtro; texto de versículo sob demanda.

**v2+ (futuro)**
- Linha do tempo cronológica (5ª lente).
- Tabela das Nações (Gênesis 10) e genealogias laterais.
- Mapas de lugares (openbible.info geocoding).
- Múltiplas traduções e idioma inglês.
- Exportar/compartilhar imagem da árvore.

---

## 12. Critérios de sucesso (v1)

- Buscar qualquer pessoa do dataset e ver seu caminho destacado em ≤ 2 cliques.
- Alternar entre as quatro lentes sem recarregar nem perder seleção.
- Abrir o painel de controvérsia em José, Davi (fork) e Salatiel/Zorobabel e ler posições com fontes.
- Cada pessoa exibe referência e busca o versículo correto via API.
- Lighthouse: acessibilidade ≥ 90; sem erros de hidratação.

---

## 13. Riscos e cuidados

- **Acurácia de transliteração** (sobretudo na linha de Lucas): nomes variam por tradução. O dataset semente deve ser revisado contra a Almeida escolhida.
- **Neutralidade:** o app não pode soar como tomando partido na controvérsia.
- **Limites de API:** cache obrigatório no texto de versículo.
- **Layout de DAG:** múltiplos pais (Salatiel, José) exigem testar o dagre para não cruzar arestas de forma ilegível.
