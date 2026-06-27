# Árvore Genealógica Bíblica v1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive browser-based genealogy app from Adam to Jesus with four views, neutral treatment of the Mateus×Lucas divergence, and on-demand verse lookup.

**Architecture:** Single Next.js 16 App Router app. One JSON data source (`data/genealogia.json`) consumed by four view adapters. Shared state via React Context in `components/genealogy-app.tsx`. URL sync via query params. Bible text fetched on-demand with in-memory cache.

**Tech Stack:** Next.js 16, TypeScript, Tailwind v4, shadcn/ui, @xyflow/react (React Flow v12), @dagrejs/dagre, lucide-react, Oxlint, Vitest.

## Global Constraints

- All UI copy in Portuguese, sentence case, direct verbs.
- No `localStorage` / `sessionStorage` — state in React + URL only.
- Verse text never in JSON — fetched via API under click, cached in memory.
- `id` slugs are immutable once committed.
- Every pessoa node must have ≥ 1 `ref`.
- Component extracted whenever reused in 2+ places (`ui/` = atoms layer via shadcn).
- Neutral tone in all controversy content — present interpretations, not verdicts.
- Oxlint replaces ESLint; `next build` skips lint via `eslint.ignoreDuringBuilds: true`.
- Translation: ARA (Almeida Revista e Atualizada). API translation ID must be verified at Task 6 before hardcoding.

---

### Task 1: Project setup

**Files:**
- Modify: `package.json`
- Modify: `next.config.ts`
- Modify: `app/globals.css`
- Delete: `eslint.config.mjs`
- Create: `vitest.config.ts`
- Create: `lib/utils.ts`
- Create folders: `components/ui/`, `lib/`, `data/`, `docs/fontes-controversia.md`

**Interfaces:**
- Produces: `cn()` from `lib/utils.ts`; color CSS tokens in `globals.css`; working `npm test` and `npm run lint` scripts.

- [ ] **Step 1: Install dependencies**

```bash
npm install @xyflow/react @dagrejs/dagre lucide-react
npm install -D oxlint vitest @vitest/ui
npx shadcn@latest init --defaults
npx shadcn@latest add button input badge table sheet separator scroll-area
```

- [ ] **Step 2: Remove ESLint, configure Oxlint**

Delete `eslint.config.mjs`.

Update `package.json` scripts:
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "oxlint .",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

Also remove from `devDependencies`: `"eslint"` and `"eslint-config-next"`.

- [ ] **Step 3: Disable Next.js built-in lint on build**

`next.config.ts`:
```ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
}

export default nextConfig
```

- [ ] **Step 4: Configure Vitest**

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['node_modules', '.next'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
})
```

- [ ] **Step 5: Add color tokens to globals.css**

In `app/globals.css`, inside `:root`:
```css
:root {
  --color-tronco: #c9962d;
  --color-mateus: #2d5fa6;
  --color-lucas: #b83232;
  --color-galho-ismael: #3a7a4a;
  --color-tribos: #6b7280;
}
```

- [ ] **Step 6: Create lib/utils.ts**

```ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

(Install deps: `npm install clsx tailwind-merge`)

- [ ] **Step 7: Create folder stubs and placeholder file**

```bash
mkdir -p components/ui lib data docs
touch docs/fontes-controversia.md
```

`docs/fontes-controversia.md` stub:
```markdown
# Fontes — Controvérsia Mateus × Lucas

Preencher na Task 11 com links para Gospel Coalition, GotQuestions PT, Catholic Answers, etc.
```

- [ ] **Step 8: Verify setup**

```bash
npm run build
npm run lint
npm test
```

Expected: build passes (no pages changed yet), lint exits 0, test suite shows "no test files found" (OK).

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: project setup — oxlint, vitest, shadcn, deps, color tokens"
```

---

### Task 2: Types

**Files:**
- Create: `lib/types.ts`

**Interfaces:**
- Produces: `Pessoa`, `Linha`, `Controversia`, `View`, `AppState`, `PessoaNodeData`, `PessoaNode`, `PessoaEdge` — consumed by all subsequent tasks.

- [ ] **Step 1: Write lib/types.ts**

```ts
import type { Node, Edge } from '@xyflow/react'

export type Linha = 'tronco' | 'mateus' | 'lucas' | 'galho-ismael' | 'tribos'

export type PaiPorFonte = {
  mateus?: string
  lucas?: string
}

export type Pessoa = {
  id: string
  nome: string
  nomeAlt?: string[]
  pai?: string | null
  paiPorFonte?: PaiPorFonte
  mae?: string | null
  conjuges?: string[]
  linhas: Linha[]
  geracao: number
  opcional?: boolean
  controversia?: string | null
  ref: string[]
  nota?: string
}

export type Controversia = {
  id: string
  titulo: string
  posicoes: {
    nome: string
    texto: string
    fontes: string[]
  }[]
}

export type View = 'tree' | 'comparison' | 'radial' | 'table'

export type AppState = {
  view: View
  pessoaSelecionada: string | null
  foco: string[]
  colapsados: Set<string>
  filtroLinha: Linha | null
  busca: string
  mostrarOpcionais: boolean
}

export type PessoaNodeData = {
  pessoa: Pessoa
  isSelected: boolean
  isFocused: boolean
  isCollapsed: boolean
  onSelect: (id: string) => void
  onToggleColapsar: (id: string) => void
} & Record<string, unknown>

export type PessoaNode = Node<PessoaNodeData, 'person'>
export type PessoaEdge = Edge<{ linha: Linha; tipo: 'primary' | 'alternate' }>

export type BuildOptions = {
  selecionado: string | null
  foco: string[]
  colapsados: Set<string>
  mostrarOpcionais: boolean
  filtroLinha: Linha | null
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add core type definitions"
```

---

### Task 3: Seed dataset

**Files:**
- Create: `data/genealogia.json`
- Create: `data/controversias.json`

**Interfaces:**
- Produces: typed JSON arrays consumed by `lib/data.ts`.

- [ ] **Step 1: Create data/genealogia.json**

```json
[
  {"id":"adao","nome":"Adão","linhas":["tronco"],"geracao":1,"ref":["GEN.5.1"],"nota":"Primeiro homem; criado do pó da terra (Gn 2:7)"},
  {"id":"set","nome":"Set","pai":"adao","linhas":["tronco"],"geracao":2,"ref":["GEN.5.3"]},
  {"id":"enos","nome":"Enós","pai":"set","linhas":["tronco"],"geracao":3,"ref":["GEN.5.6"]},
  {"id":"quenan","nome":"Quenã","pai":"enos","linhas":["tronco"],"geracao":4,"ref":["GEN.5.9"]},
  {"id":"maalalel","nome":"Maalalel","pai":"quenan","linhas":["tronco"],"geracao":5,"ref":["GEN.5.12"]},
  {"id":"jerede","nome":"Jerede","pai":"maalalel","linhas":["tronco"],"geracao":6,"ref":["GEN.5.15"]},
  {"id":"enoque","nome":"Enoque","pai":"jerede","linhas":["tronco"],"geracao":7,"ref":["GEN.5.18"],"nota":"Andou com Deus e desapareceu (Gn 5:24)"},
  {"id":"matusalem","nome":"Matusalém","pai":"enoque","linhas":["tronco"],"geracao":8,"ref":["GEN.5.21"]},
  {"id":"lamec","nome":"Lameque","pai":"matusalem","linhas":["tronco"],"geracao":9,"ref":["GEN.5.25"]},
  {"id":"noe","nome":"Noé","pai":"lamec","linhas":["tronco"],"geracao":10,"ref":["GEN.5.28"],"nota":"Construiu a arca; sobreviveu ao dilúvio (Gn 6–9)"},
  {"id":"sem","nome":"Sem","pai":"noe","linhas":["tronco"],"geracao":11,"ref":["GEN.11.10"]},
  {"id":"arfaxade","nome":"Arfaxade","pai":"sem","linhas":["tronco"],"geracao":12,"ref":["GEN.11.12"]},
  {"id":"caina-lxx","nome":"Cainã","pai":"arfaxade","linhas":["tronco"],"geracao":13,"opcional":true,"ref":["LUK.3.36"],"nota":"Presente em Lucas 3:36 e na Septuaginta (Gn 11:12 LXX); ausente no Texto Massorético. Não confundir com Cainã de Gn 4:17."},
  {"id":"sala","nome":"Salá","pai":"arfaxade","paiPorFonte":{"lucas":"caina-lxx"},"linhas":["tronco"],"geracao":13,"ref":["GEN.11.14","LUK.3.35"]},
  {"id":"eber","nome":"Éber","pai":"sala","linhas":["tronco"],"geracao":14,"ref":["GEN.11.16"]},
  {"id":"pelegue","nome":"Pelegue","pai":"eber","linhas":["tronco"],"geracao":15,"ref":["GEN.11.18"]},
  {"id":"reu","nome":"Reú","pai":"pelegue","linhas":["tronco"],"geracao":16,"ref":["GEN.11.20"]},
  {"id":"serugue","nome":"Serugue","pai":"reu","linhas":["tronco"],"geracao":17,"ref":["GEN.11.22"]},
  {"id":"naor","nome":"Naor","pai":"serugue","linhas":["tronco"],"geracao":18,"ref":["GEN.11.24"]},
  {"id":"tera","nome":"Tera","pai":"naor","linhas":["tronco"],"geracao":19,"ref":["GEN.11.26"]},
  {"id":"abraao","nome":"Abraão","nomeAlt":["Abrão"],"pai":"tera","linhas":["tronco"],"geracao":20,"ref":["GEN.11.26","GEN.17.5"],"nota":"Nome mudado de Abrão para Abraão em Gn 17:5"},
  {"id":"isaque","nome":"Isaque","pai":"abraao","mae":"Sara","linhas":["tronco"],"geracao":21,"ref":["GEN.21.3"]},
  {"id":"jaco","nome":"Jacó","nomeAlt":["Israel"],"pai":"isaque","linhas":["tronco"],"geracao":22,"ref":["GEN.25.26","GEN.32.28"],"nota":"Nome mudado para Israel em Gn 32:28"},
  {"id":"juda","nome":"Judá","pai":"jaco","mae":"Leia","linhas":["tronco"],"geracao":23,"ref":["GEN.29.35","MAT.1.2"]},
  {"id":"perez","nome":"Perez","pai":"juda","mae":"Tamar","linhas":["tronco"],"geracao":24,"ref":["GEN.38.29","MAT.1.3"]},
  {"id":"esrom","nome":"Esrom","pai":"perez","linhas":["tronco"],"geracao":25,"ref":["GEN.46.12","MAT.1.3"]},
  {"id":"aminadabe","nome":"Aminadabe","pai":"esrom","linhas":["tronco"],"geracao":26,"ref":["RUT.4.19","MAT.1.4"]},
  {"id":"naassom","nome":"Naassom","pai":"aminadabe","linhas":["tronco"],"geracao":27,"ref":["RUT.4.20","MAT.1.4"]},
  {"id":"salmom","nome":"Salmom","pai":"naassom","linhas":["tronco"],"geracao":28,"ref":["RUT.4.20","MAT.1.5"]},
  {"id":"boaz","nome":"Boaz","pai":"salmom","mae":"Raabe","linhas":["tronco"],"geracao":29,"ref":["RUT.4.21","MAT.1.5"]},
  {"id":"obede","nome":"Obede","pai":"boaz","mae":"Rute","linhas":["tronco"],"geracao":30,"ref":["RUT.4.21","MAT.1.5"]},
  {"id":"jesse","nome":"Jessé","pai":"obede","linhas":["tronco"],"geracao":31,"ref":["RUT.4.22","MAT.1.6"]},
  {"id":"davi","nome":"Davi","pai":"jesse","linhas":["tronco","mateus","lucas"],"geracao":32,"ref":["RUT.4.22","MAT.1.6","LUK.3.31"],"controversia":"bifurcacao-davi","nota":"Ponto de bifurcação: Mateus continua por Salomão; Lucas por Natã"},
  {"id":"ismael","nome":"Ismael","pai":"abraao","mae":"Hagar","linhas":["galho-ismael"],"geracao":21,"ref":["GEN.16.11","GEN.25.12"]},
  {"id":"nebaiote","nome":"Nebaiote","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.13"]},
  {"id":"quedar","nome":"Quedar","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.13"]},
  {"id":"adbeel","nome":"Adbeel","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.13"]},
  {"id":"mibsao","nome":"Mibsão","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.13"]},
  {"id":"misma","nome":"Mismã","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.14"]},
  {"id":"duma","nome":"Dumá","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.14"]},
  {"id":"massa","nome":"Massá","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.14"]},
  {"id":"hadade","nome":"Hadade","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.15"]},
  {"id":"tema","nome":"Tema","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.15"]},
  {"id":"jetur","nome":"Jetur","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.15"]},
  {"id":"nafis","nome":"Náfis","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.15"]},
  {"id":"quedema","nome":"Quedemá","pai":"ismael","linhas":["galho-ismael"],"geracao":22,"ref":["GEN.25.15"]},
  {"id":"ruben","nome":"Rúben","pai":"jaco","mae":"Leia","linhas":["tribos"],"geracao":23,"ref":["GEN.29.32"]},
  {"id":"simeao","nome":"Simeão","pai":"jaco","mae":"Leia","linhas":["tribos"],"geracao":23,"ref":["GEN.29.33"]},
  {"id":"levi","nome":"Levi","pai":"jaco","mae":"Leia","linhas":["tribos"],"geracao":23,"ref":["GEN.29.34"]},
  {"id":"da","nome":"Dã","pai":"jaco","mae":"Bila","linhas":["tribos"],"geracao":23,"ref":["GEN.30.6"]},
  {"id":"naftali","nome":"Naftali","pai":"jaco","mae":"Bila","linhas":["tribos"],"geracao":23,"ref":["GEN.30.8"]},
  {"id":"gade","nome":"Gade","pai":"jaco","mae":"Zilpa","linhas":["tribos"],"geracao":23,"ref":["GEN.30.11"]},
  {"id":"aser","nome":"Aser","pai":"jaco","mae":"Zilpa","linhas":["tribos"],"geracao":23,"ref":["GEN.30.13"]},
  {"id":"issacar","nome":"Issacar","pai":"jaco","mae":"Leia","linhas":["tribos"],"geracao":23,"ref":["GEN.30.18"]},
  {"id":"zebulom","nome":"Zebulom","pai":"jaco","mae":"Leia","linhas":["tribos"],"geracao":23,"ref":["GEN.30.20"]},
  {"id":"jose-tribo","nome":"José","pai":"jaco","mae":"Raquel","linhas":["tribos"],"geracao":23,"ref":["GEN.30.24"],"nota":"José, filho de Jacó e Raquel; não confundir com José, pai de Jesus"},
  {"id":"benjamim","nome":"Benjamim","pai":"jaco","mae":"Raquel","linhas":["tribos"],"geracao":23,"ref":["GEN.35.18"]},
  {"id":"salomao","nome":"Salomão","pai":"davi","mae":"Bate-Seba","linhas":["mateus"],"geracao":33,"ref":["MAT.1.6"]},
  {"id":"nata","nome":"Natã","pai":"davi","linhas":["lucas"],"geracao":33,"ref":["LUK.3.31"],"nota":"Filho de Davi; inicia a linha genealógica de Lucas (diferente do profeta Natã)"},
  {"id":"jeconias","nome":"Jeconias","pai":null,"linhas":["mateus"],"geracao":46,"ref":["MAT.1.11"],"nota":"Último rei antes da deportação para a Babilônia; seus antepassados (Roboão→Josias) são acrescentados na Task 15"},
  {"id":"neri","nome":"Neri","pai":null,"linhas":["lucas"],"geracao":52,"ref":["LUK.3.27"],"nota":"Pai de Salatiel segundo Lucas; seus antepassados (Natã→Neri) são acrescentados na Task 15"},
  {"id":"salatiel","nome":"Salatiel","pai":"jeconias","paiPorFonte":{"mateus":"jeconias","lucas":"neri"},"linhas":["mateus","lucas"],"geracao":47,"controversia":"salatiel-pais","ref":["MAT.1.12","LUK.3.27"],"nota":"Nó compartilhado: pai = Jeconias (Mateus) ou Neri (Lucas)"},
  {"id":"zorobabel","nome":"Zorobabel","pai":"salatiel","linhas":["mateus","lucas"],"geracao":48,"ref":["MAT.1.12","LUK.3.27"],"nota":"Único nó após Salatiel em que as linhas convergem antes de se separarem novamente"},
  {"id":"abiude","nome":"Abiúde","pai":"zorobabel","linhas":["mateus"],"geracao":49,"ref":["MAT.1.13"]},
  {"id":"resa","nome":"Resa","pai":"zorobabel","linhas":["lucas"],"geracao":55,"ref":["LUK.3.27"]},
  {"id":"jaco-mat","nome":"Jacó","pai":null,"linhas":["mateus"],"geracao":57,"ref":["MAT.1.15"],"nota":"Pai de José segundo Mateus 1:16; seus antepassados (Abiúde→Jacó) são acrescentados na Task 15"},
  {"id":"heli","nome":"Heli","pai":null,"linhas":["lucas"],"geracao":73,"ref":["LUK.3.23"],"nota":"Pai de José segundo Lucas 3:23; seus antepassados (Resa→Heli) são acrescentados na Task 15"},
  {"id":"jose-pai-jesus","nome":"José","pai":"jaco-mat","paiPorFonte":{"mateus":"jaco-mat","lucas":"heli"},"linhas":["mateus","lucas"],"geracao":58,"controversia":"pai-de-jose","ref":["MAT.1.16","LUK.3.23"],"nota":"Mateus: filho de Jacó; Lucas: filho de Heli"},
  {"id":"jesus","nome":"Jesus","nomeAlt":["Cristo","Emanuel"],"pai":"jose-pai-jesus","mae":"Maria","linhas":["mateus","lucas"],"geracao":59,"ref":["MAT.1.16","LUK.3.23"]}
]
```

- [ ] **Step 2: Create data/controversias.json**

```json
[
  {
    "id": "bifurcacao-davi",
    "titulo": "Por que há duas genealogias diferentes a partir de Davi?",
    "posicoes": [
      {
        "nome": "Linha de José (Mateus) × Linha de Maria (Lucas)",
        "texto": "Mateus traçaria a linhagem legal de José pelo trono de Salomão; Lucas traçaria a linhagem biológica de Maria por Natã. José aparece em Lucas como genro de Heli, não filho biológico.",
        "fontes": ["https://www.gotquestions.org/Portuguese/genealogia-Jesus.html"]
      },
      {
        "nome": "Casamento de levirato",
        "texto": "Jacó e Heli teriam sido meios-irmãos. Heli morreu sem filhos; Jacó se casou com a viúva e gerou José como filho legal de Heli. Proposta de Júlio Africano (séc. III), citada por Eusébio de Cesareia.",
        "fontes": ["https://www.ccel.org/ccel/eusebius/history.ii.vii.html"]
      },
      {
        "nome": "Visão crítica/acadêmica",
        "texto": "As harmonizações são elaborações posteriores; as genealogias podem ser construções teológicas com propósitos distintos — Mateus visando o messias real, Lucas visando o messias universal.",
        "fontes": ["https://www.staseos.net/the-two-genealogies-of-jesus/"]
      }
    ]
  },
  {
    "id": "salatiel-pais",
    "titulo": "Quem era o pai de Salatiel?",
    "posicoes": [
      {
        "nome": "Mateus: filho de Jeconias",
        "texto": "Mateus 1:12 afirma que Jeconias gerou Salatiel após a deportação para a Babilônia.",
        "fontes": ["MAT.1.12"]
      },
      {
        "nome": "Lucas: filho de Neri",
        "texto": "Lucas 3:27 afirma que Salatiel era filho de Neri — distinto de Jeconias.",
        "fontes": ["LUK.3.27"]
      },
      {
        "nome": "Harmonização por levirato",
        "texto": "Neri teria morrido sem filhos; Jeconias (ou um irmão) se casou com a viúva, tornando-se pai legal de Salatiel.",
        "fontes": []
      }
    ]
  },
  {
    "id": "pai-de-jose",
    "titulo": "Quem era o pai de José, marido de Maria?",
    "posicoes": [
      {
        "nome": "Jacó (Mateus 1:16)",
        "texto": "Mateus afirma explicitamente: 'Jacó gerou José, marido de Maria'.",
        "fontes": ["MAT.1.16"]
      },
      {
        "nome": "Heli (Lucas 3:23)",
        "texto": "Lucas afirma que José era 'filho (como se cuidava) de Heli'. A expressão 'como se cuidava' pode indicar que a genealogia inteira de Lucas é suposta/legal.",
        "fontes": ["LUK.3.23"]
      },
      {
        "nome": "Linha de Maria via levirato",
        "texto": "Heli era o pai biológico de Maria; José era genro e aparece na genealogia de Lucas como filho legal de Heli por costume judaico.",
        "fontes": ["https://www.gotquestions.org/Portuguese/genealogia-Jesus.html"]
      },
      {
        "nome": "Visão crítica/acadêmica",
        "texto": "A contradição pode ser irreconciliável. Ambas as genealogias servem a propósitos teológicos distintos e não pretendem ser registros históricos estritamente literais.",
        "fontes": ["https://www.staseos.net/the-two-genealogies-of-jesus/"]
      }
    ]
  }
]
```

- [ ] **Step 3: Commit**

```bash
git add data/
git commit -m "feat: add seed dataset (69 nodes) and controversy content"
```

---

### Task 4: Data utilities

**Files:**
- Create: `lib/data.ts`
- Create: `tests/lib/data.test.ts`

**Interfaces:**
- Consumes: `Pessoa`, `Controversia` from `lib/types.ts`; JSON from `data/`.
- Produces: `loadPessoas()`, `loadControversias()`, `ancestrais()`, `descendentes()`, `caminhoAte()`, `buscar()`.

- [ ] **Step 1: Write failing tests**

Create `tests/lib/data.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { ancestrais, descendentes, caminhoAte, buscar } from '@/lib/data'
import type { Pessoa } from '@/lib/types'

const p = (id: string, pai?: string, nomeAlt?: string[]): Pessoa => ({
  id, nome: id, pai, nomeAlt, linhas: ['tronco'], geracao: 1, ref: ['GEN.1.1'],
})

const pessoas: Pessoa[] = [p('a'), p('b', 'a'), p('c', 'b'), p('d', 'b')]

describe('ancestrais', () => {
  it('returns ancestor chain', () => {
    expect(ancestrais('c', pessoas)).toEqual(['b', 'a'])
  })
  it('returns [] for root node', () => {
    expect(ancestrais('a', pessoas)).toEqual([])
  })
})

describe('descendentes', () => {
  it('returns all descendants', () => {
    expect(descendentes('a', pessoas).sort()).toEqual(['b', 'c', 'd'])
  })
  it('returns [] for leaf node', () => {
    expect(descendentes('c', pessoas)).toEqual([])
  })
})

describe('caminhoAte', () => {
  it('returns path from root to node inclusive', () => {
    expect(caminhoAte('c', pessoas)).toEqual(['a', 'b', 'c'])
  })
})

describe('buscar', () => {
  it('finds by nome (case insensitive)', () => {
    const result = buscar('B', [p('foo', undefined, undefined), { ...p('bar'), nome: 'Boaz' }])
    expect(result[0].id).toBe('bar')
  })
  it('finds by nomeAlt', () => {
    const result = buscar('israel', [{ ...p('jaco'), nomeAlt: ['Israel'] }])
    expect(result).toHaveLength(1)
  })
  it('returns [] for empty query', () => {
    expect(buscar('', pessoas)).toEqual([])
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test
```

Expected: `Cannot find module '@/lib/data'`.

- [ ] **Step 3: Implement lib/data.ts**

```ts
import type { Pessoa, Controversia } from '@/lib/types'
import pessoasJson from '@/data/genealogia.json'
import controversiasJson from '@/data/controversias.json'

export function loadPessoas(): Pessoa[] {
  return pessoasJson as Pessoa[]
}

export function loadControversias(): Controversia[] {
  return controversiasJson as Controversia[]
}

export function ancestrais(id: string, pessoas: Pessoa[]): string[] {
  const byId = new Map(pessoas.map(p => [p.id, p]))
  const result: string[] = []
  let curr = byId.get(id)
  while (curr?.pai) {
    result.push(curr.pai)
    curr = byId.get(curr.pai)
  }
  return result
}

export function descendentes(id: string, pessoas: Pessoa[]): string[] {
  const byPai = new Map<string, string[]>()
  pessoas.forEach(p => {
    if (p.pai) {
      const arr = byPai.get(p.pai) ?? []
      arr.push(p.id)
      byPai.set(p.pai, arr)
    }
  })
  const result: string[] = []
  const queue = [id]
  while (queue.length) {
    const curr = queue.shift()!
    const kids = byPai.get(curr) ?? []
    result.push(...kids)
    queue.push(...kids)
  }
  return result
}

export function caminhoAte(id: string, pessoas: Pessoa[]): string[] {
  return [id, ...ancestrais(id, pessoas)].reverse()
}

export function buscar(query: string, pessoas: Pessoa[]): Pessoa[] {
  const q = query.toLowerCase().trim()
  if (!q) return []
  return pessoas.filter(p =>
    p.nome.toLowerCase().includes(q) ||
    p.nomeAlt?.some(a => a.toLowerCase().includes(q))
  )
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test
```

Expected: all 7 tests pass.

- [ ] **Step 5: Commit**

```bash
git add lib/data.ts tests/lib/data.test.ts
git commit -m "feat: data utilities with tests"
```

---

### Task 5: Graph utilities

**Files:**
- Create: `lib/graph.ts`
- Create: `tests/lib/graph.test.ts`

**Interfaces:**
- Consumes: `Pessoa`, `Linha`, `BuildOptions`, `PessoaNode`, `PessoaEdge` from `lib/types.ts`.
- Produces: `buildNodes()`, `buildEdges()`, `layoutDagre()`, `layoutRadial()`.

- [ ] **Step 1: Write failing tests**

Create `tests/lib/graph.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { buildNodes, buildEdges, layoutDagre } from '@/lib/graph'
import type { Pessoa, BuildOptions } from '@/lib/types'

const opts: BuildOptions = {
  selecionado: null, foco: [], colapsados: new Set(),
  mostrarOpcionais: false, filtroLinha: null,
}

const pessoas: Pessoa[] = [
  { id: 'a', nome: 'Adão', linhas: ['tronco'], geracao: 1, ref: ['GEN.5.1'] },
  { id: 'b', nome: 'Set', pai: 'a', linhas: ['tronco'], geracao: 2, ref: ['GEN.5.3'] },
  { id: 'c', nome: 'Cainã-LXX', pai: 'a', linhas: ['tronco'], geracao: 2, ref: ['LUK.3.36'], opcional: true },
]

describe('buildNodes', () => {
  it('excludes optional nodes when mostrarOpcionais=false', () => {
    const nodes = buildNodes(pessoas, opts)
    expect(nodes.map(n => n.id)).not.toContain('c')
  })
  it('includes optional nodes when mostrarOpcionais=true', () => {
    const nodes = buildNodes(pessoas, { ...opts, mostrarOpcionais: true })
    expect(nodes.map(n => n.id)).toContain('c')
  })
})

describe('buildEdges', () => {
  it('creates edge from pai to child', () => {
    const edges = buildEdges(pessoas, opts)
    expect(edges.some(e => e.source === 'a' && e.target === 'b')).toBe(true)
  })
  it('creates alternate edge for paiPorFonte', () => {
    const com2pais: Pessoa[] = [
      ...pessoas.slice(0, 2),
      { id: 'd', nome: 'X', pai: 'a', paiPorFonte: { mateus: 'a', lucas: 'b' }, linhas: ['mateus', 'lucas'], geracao: 3, ref: ['MAT.1.1'] },
    ]
    const edges = buildEdges(com2pais, opts)
    expect(edges.filter(e => e.target === 'd')).toHaveLength(2)
  })
})

describe('layoutDagre', () => {
  it('assigns non-zero positions to nodes', () => {
    const nodes = buildNodes(pessoas.slice(0, 2), opts)
    const edges = buildEdges(pessoas.slice(0, 2), opts)
    const laid = layoutDagre(nodes, edges)
    expect(laid[1].position.y).toBeGreaterThan(laid[0].position.y)
  })
})
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npm test
```

- [ ] **Step 3: Implement lib/graph.ts**

```ts
import dagre from '@dagrejs/dagre'
import type { Pessoa, Linha, BuildOptions, PessoaNode, PessoaEdge } from '@/lib/types'

const NODE_WIDTH = 160
const NODE_HEIGHT = 56
const RING_RADIUS = 130

function filterPessoas(pessoas: Pessoa[], opts: BuildOptions): Pessoa[] {
  return pessoas.filter(p => {
    if (p.opcional && !opts.mostrarOpcionais) return false
    if (opts.filtroLinha && !p.linhas.includes(opts.filtroLinha)) return false
    return true
  })
}

export function buildNodes(pessoas: Pessoa[], opts: BuildOptions): PessoaNode[] {
  return filterPessoas(pessoas, opts).map(p => ({
    id: p.id,
    type: 'person' as const,
    position: { x: 0, y: 0 },
    data: {
      pessoa: p,
      isSelected: opts.selecionado === p.id,
      isFocused: opts.foco.includes(p.id),
      isCollapsed: opts.colapsados.has(p.id),
      onSelect: () => {},
      onToggleColapsar: () => {},
    },
  }))
}

export function buildEdges(pessoas: Pessoa[], opts: BuildOptions): PessoaEdge[] {
  const visible = new Set(filterPessoas(pessoas, opts).map(p => p.id))
  const edges: PessoaEdge[] = []

  pessoas.forEach(p => {
    if (!visible.has(p.id)) return

    if (p.pai && visible.has(p.pai)) {
      edges.push({
        id: `${p.pai}-${p.id}`,
        source: p.pai,
        target: p.id,
        data: { linha: p.linhas[0] ?? 'tronco', tipo: 'primary' },
      })
    }

    if (p.paiPorFonte) {
      Object.entries(p.paiPorFonte).forEach(([fonte, paiId]) => {
        if (paiId && paiId !== p.pai && visible.has(paiId)) {
          edges.push({
            id: `${paiId}-${p.id}-${fonte}`,
            source: paiId,
            target: p.id,
            style: { strokeDasharray: '5 4' },
            data: { linha: fonte as Linha, tipo: 'alternate' },
          })
        }
      })
    }
  })

  return edges
}

export function layoutDagre(nodes: PessoaNode[], edges: PessoaEdge[]): PessoaNode[] {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: 'TB', ranksep: 80, nodesep: 40, marginx: 20, marginy: 20 })

  nodes.forEach(n => g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT }))
  edges.forEach(e => g.setEdge(e.source, e.target))

  dagre.layout(g)

  return nodes.map(n => {
    const { x, y } = g.node(n.id)
    return { ...n, position: { x: x - NODE_WIDTH / 2, y: y - NODE_HEIGHT / 2 } }
  })
}

export function layoutRadial(
  pessoas: Pessoa[],
  opts: BuildOptions,
  raizId = 'adao',
): Map<string, { x: number; y: number }> {
  const filtered = filterPessoas(pessoas, opts)
  const byId = new Map(filtered.map(p => [p.id, p]))
  const children = new Map<string, string[]>()

  filtered.forEach(p => {
    if (p.pai && byId.has(p.pai)) {
      const arr = children.get(p.pai) ?? []
      arr.push(p.id)
      children.set(p.pai, arr)
    }
  })

  const positions = new Map<string, { x: number; y: number }>()

  function assign(id: string, start: number, end: number, depth: number) {
    if (!byId.has(id)) return
    const angle = (start + end) / 2
    const r = depth * RING_RADIUS
    positions.set(id, { x: r * Math.cos(angle), y: r * Math.sin(angle) })
    const kids = children.get(id) ?? []
    if (!kids.length) return
    const step = (end - start) / kids.length
    kids.forEach((kid, i) => assign(kid, start + i * step, start + (i + 1) * step, depth + 1))
  }

  assign(raizId, -Math.PI / 2, (3 * Math.PI) / 2, 0)
  return positions
}
```

- [ ] **Step 4: Run — expect PASS**

```bash
npm test
```

- [ ] **Step 5: Commit**

```bash
git add lib/graph.ts tests/lib/graph.test.ts
git commit -m "feat: graph utilities (buildNodes, buildEdges, layoutDagre, layoutRadial) with tests"
```

---

### Task 6: Bible API

**Files:**
- Create: `lib/bible-api.ts`
- Create: `tests/lib/bible-api.test.ts`

**Interfaces:**
- Produces: `fetchVersiculo(ref: string): Promise<string>`, `clearCache(): void`.

- [ ] **Step 1: Verify HelloAO translation ID**

Before implementing, run in a browser console or Node REPL:
```js
const r = await fetch('https://bible.helloao.org/api/available_translations.json')
const data = await r.json()
console.log(data.translations.filter(t => t.language === 'pt' || t.language === 'por'))
```

Note the `id` field of the ARA translation. Update `HELLO_AO_TRANSLATION` constant accordingly. If ARA is not available, use ARC or note to use the fallback.

- [ ] **Step 2: Write failing tests**

Create `tests/lib/bible-api.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchVersiculo, clearCache } from '@/lib/bible-api'

beforeEach(() => clearCache())

describe('fetchVersiculo', () => {
  it('fetches verse text', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ verses: [{ number: 1, text: 'No princípio...' }] }),
    } as unknown as Response)

    const result = await fetchVersiculo('GEN.1.1')
    expect(result).toBe('No princípio...')
  })

  it('caches: second call does not fetch again', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ verses: [{ number: 1, text: 'cached' }] }),
    } as unknown as Response)

    await fetchVersiculo('GEN.1.1')
    await fetchVersiculo('GEN.1.1')
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1)
  })

  it('falls back when primary fails', async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404 } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ text: 'fallback text' }),
      } as unknown as Response)

    const result = await fetchVersiculo('GEN.1.1')
    expect(result).toBe('fallback text')
  })
})
```

- [ ] **Step 3: Run — expect FAIL**

```bash
npm test
```

- [ ] **Step 4: Implement lib/bible-api.ts**

```ts
// Primary: HelloAO — verify HELLO_AO_TRANSLATION at Step 1 above
const HELLO_AO_BASE = 'https://bible.helloao.org/api'
const HELLO_AO_TRANSLATION = 'ARA' // TODO: replace with verified ID from Step 1
const FALLBACK_BASE = 'https://bible-api.com'
const FALLBACK_TRANSLATION = 'almeida'

const cache = new Map<string, string>()

export function clearCache(): void {
  cache.clear()
}

function parseRef(ref: string): { book: string; chapter: number; verse: number } {
  const [book, ch, v] = ref.split('.')
  return { book, chapter: Number(ch), verse: Number(v) }
}

async function fromHelloAO(ref: string): Promise<string> {
  const { book, chapter, verse } = parseRef(ref)
  const url = `${HELLO_AO_BASE}/${HELLO_AO_TRANSLATION}/${book}/${chapter}.json`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HelloAO ${res.status}`)
  const data = await res.json()
  const v = (data.verses as { number: number; text: string }[])?.find(v => v.number === verse)
  if (!v) throw new Error(`Versículo ${verse} não encontrado`)
  return v.text.trim()
}

async function fromFallback(ref: string): Promise<string> {
  const { book, chapter, verse } = parseRef(ref)
  const url = `${FALLBACK_BASE}/${book}+${chapter}:${verse}?translation=${FALLBACK_TRANSLATION}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Fallback ${res.status}`)
  const data = await res.json()
  return ((data.text as string) ?? '').trim()
}

export async function fetchVersiculo(ref: string): Promise<string> {
  if (cache.has(ref)) return cache.get(ref)!
  let text: string
  try {
    text = await fromHelloAO(ref)
  } catch {
    text = await fromFallback(ref)
  }
  cache.set(ref, text)
  return text
}
```

- [ ] **Step 5: Run — expect PASS**

```bash
npm test
```

- [ ] **Step 6: Commit**

```bash
git add lib/bible-api.ts tests/lib/bible-api.test.ts
git commit -m "feat: bible API with in-memory cache and fallback"
```

---

### Task 7: App shell + URL state

**Files:**
- Create: `components/genealogy-app.tsx`
- Create: `components/view-switcher.tsx`
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: `loadPessoas`, `caminhoAte`, `buscar` from `lib/data.ts`; all types.
- Produces: `GenealogyContext`, `useGenealogy()` hook consumed by all view components.

- [ ] **Step 1: Create components/genealogy-app.tsx**

```tsx
'use client'

import { createContext, useContext, useState, useCallback, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { Pessoa, Linha, View, AppState } from '@/lib/types'
import { loadPessoas, caminhoAte, buscar } from '@/lib/data'
import { ViewSwitcher } from './view-switcher'

type GenealogyContextValue = {
  pessoas: Pessoa[]
  estado: AppState
  setView: (v: View) => void
  selecionarPessoa: (id: string | null) => void
  clearFoco: () => void
  toggleColapsar: (id: string) => void
  setFiltroLinha: (l: Linha | null) => void
  setBusca: (s: string) => void
  toggleOpcionais: () => void
}

const GenealogyContext = createContext<GenealogyContextValue | null>(null)

export function useGenealogy() {
  const ctx = useContext(GenealogyContext)
  if (!ctx) throw new Error('useGenealogy must be used inside GenealogyApp')
  return ctx
}

function Inner({ pessoas }: { pessoas: Pessoa[] }) {
  const router = useRouter()
  const params = useSearchParams()

  const [estado, setEstado] = useState<AppState>(() => {
    const pessoaParam = params.get('pessoa')
    return {
      view: (params.get('view') as View) ?? 'tree',
      pessoaSelecionada: pessoaParam,
      foco: pessoaParam && params.get('foco') === 'true'
        ? caminhoAte(pessoaParam, pessoas)
        : [],
      colapsados: new Set<string>(),
      filtroLinha: null,
      busca: '',
      mostrarOpcionais: false,
    }
  })

  useEffect(() => {
    const p = new URLSearchParams()
    if (estado.view !== 'tree') p.set('view', estado.view)
    if (estado.pessoaSelecionada) p.set('pessoa', estado.pessoaSelecionada)
    if (estado.foco.length > 0) p.set('foco', 'true')
    const qs = p.toString()
    router.replace(qs ? `?${qs}` : '/', { scroll: false })
  }, [estado.view, estado.pessoaSelecionada, estado.foco, router])

  const setView = useCallback((v: View) => setEstado(s => ({ ...s, view: v })), [])

  const selecionarPessoa = useCallback((id: string | null) => {
    setEstado(s => ({
      ...s,
      pessoaSelecionada: id,
      foco: id ? caminhoAte(id, pessoas) : [],
    }))
  }, [pessoas])

  const clearFoco = useCallback(() => setEstado(s => ({ ...s, foco: [] })), [])

  const toggleColapsar = useCallback((id: string) => {
    setEstado(s => {
      const c = new Set(s.colapsados)
      c.has(id) ? c.delete(id) : c.add(id)
      return { ...s, colapsados: c }
    })
  }, [])

  const setFiltroLinha = useCallback((l: Linha | null) =>
    setEstado(s => ({ ...s, filtroLinha: l })), [])

  const setBusca = useCallback((busca: string) => {
    setEstado(s => {
      const autoOpcionais = busca
        ? buscar(busca, pessoas).some(p => p.opcional)
        : false
      return { ...s, busca, mostrarOpcionais: autoOpcionais || s.mostrarOpcionais }
    })
  }, [pessoas])

  const toggleOpcionais = useCallback(() =>
    setEstado(s => ({ ...s, mostrarOpcionais: !s.mostrarOpcionais })), [])

  const value: GenealogyContextValue = {
    pessoas, estado, setView, selecionarPessoa, clearFoco,
    toggleColapsar, setFiltroLinha, setBusca, toggleOpcionais,
  }

  return (
    <GenealogyContext.Provider value={value}>
      <div className="flex flex-col h-screen bg-background text-foreground">
        <ViewSwitcher />
        <main className="flex-1 overflow-hidden relative">
          {/* Views injected in Tasks 8–13 */}
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            Visualização em construção
          </div>
        </main>
      </div>
    </GenealogyContext.Provider>
  )
}

export function GenealogyApp() {
  const pessoas = loadPessoas()
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen text-sm text-muted-foreground">
        Carregando...
      </div>
    }>
      <Inner pessoas={pessoas} />
    </Suspense>
  )
}
```

- [ ] **Step 2: Create components/view-switcher.tsx**

```tsx
'use client'

import { useGenealogy } from './genealogy-app'
import type { View } from '@/lib/types'
import { Button } from '@/components/ui/button'

const VIEWS: { id: View; label: string }[] = [
  { id: 'tree', label: 'Árvore' },
  { id: 'comparison', label: 'Comparação' },
  { id: 'radial', label: 'Radial' },
  { id: 'table', label: 'Tabela' },
]

export function ViewSwitcher() {
  const { estado, setView } = useGenealogy()
  return (
    <header className="border-b px-4 py-2 flex items-center gap-2 flex-shrink-0">
      <span className="font-semibold text-sm mr-4">Genealogia Bíblica</span>
      {VIEWS.map(v => (
        <Button
          key={v.id}
          variant={estado.view === v.id ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setView(v.id)}
        >
          {v.label}
        </Button>
      ))}
    </header>
  )
}
```

- [ ] **Step 3: Update app/layout.tsx**

```tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Genealogia Bíblica — Adão a Jesus',
  description: 'Explore a genealogia bíblica de Adão até Jesus com quatro visualizações interativas.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  )
}
```

- [ ] **Step 4: Update app/page.tsx**

```tsx
import { GenealogyApp } from '@/components/genealogy-app'

export default function Page() {
  return <GenealogyApp />
}
```

- [ ] **Step 5: Run dev and verify**

```bash
npm run dev
```

Open `http://localhost:3000`. Expect: header with 4 view buttons, "Visualização em construção" placeholder, no hydration errors. Switch view buttons updates URL query param.

- [ ] **Step 6: Commit**

```bash
git add components/genealogy-app.tsx components/view-switcher.tsx app/layout.tsx app/page.tsx
git commit -m "feat: app shell with shared state, URL sync, and view switcher"
```

---

### Task 8: Table view

**Files:**
- Create: `components/table-view.tsx`
- Modify: `components/genealogy-app.tsx` (swap placeholder for TableView when view==='table')

**Interfaces:**
- Consumes: `useGenealogy()` → `pessoas`, `estado`, `selecionarPessoa`, `setFiltroLinha`.
- Produces: filterable, searchable table; selecting a row calls `selecionarPessoa`.

- [ ] **Step 1: Create components/table-view.tsx**

```tsx
'use client'

import { useGenealogy } from './genealogy-app'
import { buscar } from '@/lib/data'
import type { Linha } from '@/lib/types'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

const LINHA_LABELS: Record<Linha, string> = {
  tronco: 'Tronco',
  mateus: 'Mateus',
  lucas: 'Lucas',
  'galho-ismael': 'Ismael',
  tribos: 'Tribos',
}

export function TableView() {
  const { pessoas, estado, selecionarPessoa, setFiltroLinha, setBusca, toggleOpcionais } = useGenealogy()

  const filtered = estado.busca
    ? buscar(estado.busca, pessoas).filter(p => !p.opcional || estado.mostrarOpcionais)
    : pessoas.filter(p => {
        if (p.opcional && !estado.mostrarOpcionais) return false
        if (estado.filtroLinha && !p.linhas.includes(estado.filtroLinha)) return false
        return true
      })

  return (
    <div className="flex flex-col h-full p-4 gap-3">
      <div className="flex gap-2 flex-wrap">
        <Input
          placeholder="Buscar pessoa..."
          value={estado.busca}
          onChange={e => setBusca(e.target.value)}
          className="max-w-xs"
        />
        <Button
          variant={estado.filtroLinha === null ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFiltroLinha(null)}
        >
          Todas
        </Button>
        {(['tronco', 'mateus', 'lucas', 'galho-ismael', 'tribos'] as Linha[]).map(l => (
          <Button
            key={l}
            variant={estado.filtroLinha === l ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFiltroLinha(l)}
          >
            {LINHA_LABELS[l]}
          </Button>
        ))}
        <Button
          variant={estado.mostrarOpcionais ? 'default' : 'outline'}
          size="sm"
          onClick={toggleOpcionais}
        >
          Opcionais
        </Button>
      </div>

      <ScrollArea className="flex-1 border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Geração</TableHead>
              <TableHead>Linhas</TableHead>
              <TableHead>Referências</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(p => (
              <TableRow
                key={p.id}
                className={`cursor-pointer ${estado.pessoaSelecionada === p.id ? 'bg-muted' : ''}`}
                onClick={() => selecionarPessoa(p.id)}
              >
                <TableCell className="font-medium">
                  {p.nome}
                  {p.nomeAlt?.length ? (
                    <span className="text-muted-foreground text-xs ml-1">({p.nomeAlt.join(', ')})</span>
                  ) : null}
                  {p.opcional && <Badge variant="outline" className="ml-1 text-xs">opcional</Badge>}
                </TableCell>
                <TableCell>{p.geracao}</TableCell>
                <TableCell>
                  <div className="flex gap-1 flex-wrap">
                    {p.linhas.map(l => (
                      <Badge
                        key={l}
                        variant="outline"
                        style={{ borderColor: `var(--color-${l})`, color: `var(--color-${l})` }}
                      >
                        {LINHA_LABELS[l]}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{p.ref.join(', ')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>

      <p className="text-xs text-muted-foreground">{filtered.length} pessoa(s)</p>
    </div>
  )
}
```

- [ ] **Step 2: Wire TableView into genealogy-app.tsx**

Replace the placeholder `<div>` in `<main>` with:
```tsx
import { TableView } from './table-view'

// Inside <main>:
{estado.view === 'tree' && <div className="p-8 text-muted-foreground text-sm">Árvore em construção</div>}
{estado.view === 'comparison' && <div className="p-8 text-muted-foreground text-sm">Comparação em construção</div>}
{estado.view === 'radial' && <div className="p-8 text-muted-foreground text-sm">Radial em construção</div>}
{estado.view === 'table' && <TableView />}
```

- [ ] **Step 3: Verify in browser**

```bash
npm run dev
```

Click "Tabela". Expect: table with 69 rows, busca input works, filter buttons work, selecting a row highlights it, "opcionais" toggle shows/hides Cainã LXX.

- [ ] **Step 4: Commit**

```bash
git add components/table-view.tsx components/genealogy-app.tsx
git commit -m "feat: table view with search, filter, and optional toggle"
```

---

### Task 9: Shared node component

**Files:**
- Create: `components/person-node.tsx`
- Create: `components/linha-badge.tsx`

**Interfaces:**
- Consumes: `PessoaNodeData` from `lib/types.ts`.
- Produces: `PersonNode` (React Flow custom node), `LinhaBadge` — reused in tree, radial, comparison views.

- [ ] **Step 1: Create components/linha-badge.tsx**

```tsx
import type { Linha } from '@/lib/types'
import { cn } from '@/lib/utils'

const LABELS: Record<Linha, string> = {
  tronco: 'Tronco',
  mateus: 'Mateus',
  lucas: 'Lucas',
  'galho-ismael': 'Ismael',
  tribos: 'Tribos',
}

export function LinhaBadge({ linha, className }: { linha: Linha; className?: string }) {
  return (
    <span
      className={cn('text-[10px] px-1 py-0.5 rounded border leading-none', className)}
      style={{ borderColor: `var(--color-${linha})`, color: `var(--color-${linha})` }}
    >
      {LABELS[linha]}
    </span>
  )
}
```

- [ ] **Step 2: Create components/person-node.tsx**

```tsx
'use client'

import { memo } from 'react'
import { Handle, Position } from '@xyflow/react'
import type { NodeProps } from '@xyflow/react'
import type { PessoaNodeData } from '@/lib/types'
import { LinhaBadge } from './linha-badge'
import { cn } from '@/lib/utils'
import { AlertCircle } from 'lucide-react'

export const PersonNode = memo(function PersonNode({ data }: NodeProps<PessoaNodeData>) {
  const { pessoa, isSelected, isFocused, isCollapsed, onSelect, onToggleColapsar } = data

  return (
    <div
      className={cn(
        'rounded-lg border bg-card text-card-foreground shadow-sm px-3 py-2 cursor-pointer select-none',
        'transition-opacity duration-200',
        isSelected && 'ring-2 ring-primary',
        isFocused ? 'opacity-100' : 'opacity-40',
        isSelected && 'opacity-100',
      )}
      style={{ width: 160, minHeight: 56 }}
      onClick={() => onSelect(pessoa.id)}
    >
      <Handle type="target" position={Position.Top} className="!bg-muted-foreground" />

      <div className="flex items-start justify-between gap-1">
        <span className="text-sm font-medium leading-tight line-clamp-2">{pessoa.nome}</span>
        {pessoa.controversia && (
          <AlertCircle className="w-3 h-3 text-amber-500 flex-shrink-0 mt-0.5" />
        )}
      </div>

      <div className="flex gap-1 mt-1 flex-wrap">
        {pessoa.linhas.slice(0, 2).map(l => (
          <LinhaBadge key={l} linha={l} />
        ))}
      </div>

      {isCollapsed && (
        <button
          className="text-[10px] text-muted-foreground mt-1 hover:text-foreground"
          onClick={e => { e.stopPropagation(); onToggleColapsar(pessoa.id) }}
        >
          expandir
        </button>
      )}

      <Handle type="source" position={Position.Bottom} className="!bg-muted-foreground" />
    </div>
  )
})
```

- [ ] **Step 3: Commit**

```bash
git add components/person-node.tsx components/linha-badge.tsx
git commit -m "feat: PersonNode and LinhaBadge shared components"
```

---

### Task 10: Tree view

**Files:**
- Create: `components/tree-view.tsx`
- Modify: `components/genealogy-app.tsx` (swap tree placeholder)

**Interfaces:**
- Consumes: `useGenealogy()`, `buildNodes`, `buildEdges`, `layoutDagre` from `lib/graph.ts`, `PersonNode`.
- Produces: interactive React Flow tree with dagre layout.

- [ ] **Step 1: Create components/tree-view.tsx**

```tsx
'use client'

import { useMemo, useCallback } from 'react'
import ReactFlow, {
  Background, Controls, MiniMap,
  type NodeTypes, type EdgeTypes,
  BaseEdge, getStraightPath,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useGenealogy } from './genealogy-app'
import { buildNodes, buildEdges, layoutDagre } from '@/lib/graph'
import { PersonNode } from './person-node'
import type { PessoaEdge } from '@/lib/types'

const nodeTypes: NodeTypes = { person: PersonNode }

function ColoredEdge({ id, sourceX, sourceY, targetX, targetY, data, style }: PessoaEdge & {
  sourceX: number; sourceY: number; targetX: number; targetY: number
}) {
  const [path] = getStraightPath({ sourceX, sourceY, targetX, targetY })
  const color = data?.linha ? `var(--color-${data.linha})` : 'var(--color-tronco)'
  return (
    <BaseEdge
      id={id}
      path={path}
      style={{ stroke: color, strokeWidth: 2, ...style }}
    />
  )
}

const edgeTypes: EdgeTypes = { default: ColoredEdge as never }

export function TreeView() {
  const { pessoas, estado, selecionarPessoa, toggleColapsar } = useGenealogy()

  const opts = {
    selecionado: estado.pessoaSelecionada,
    foco: estado.foco,
    colapsados: estado.colapsados,
    mostrarOpcionais: estado.mostrarOpcionais,
    filtroLinha: estado.filtroLinha,
  }

  const rawNodes = useMemo(() => buildNodes(pessoas, opts), [pessoas, opts])
  const rawEdges = useMemo(() => buildEdges(pessoas, opts), [pessoas, opts])
  const nodes = useMemo(() => layoutDagre(rawNodes, rawEdges), [rawNodes, rawEdges])

  // Inject callbacks into node data
  const nodesWithCb = useMemo(() => nodes.map(n => ({
    ...n,
    data: {
      ...n.data,
      onSelect: selecionarPessoa,
      onToggleColapsar: toggleColapsar,
    },
  })), [nodes, selecionarPessoa, toggleColapsar])

  const onNodeClick = useCallback((_: unknown, node: { id: string }) => {
    selecionarPessoa(node.id)
  }, [selecionarPessoa])

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodesWithCb}
        edges={rawEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  )
}
```

- [ ] **Step 2: Wire into genealogy-app.tsx**

```tsx
import { TreeView } from './tree-view'

// Replace tree placeholder:
{estado.view === 'tree' && <TreeView />}
```

- [ ] **Step 3: Verify in browser**

Navigate to `http://localhost:3000`. Default view is "Árvore". Expect:
- Nodes laid out top-down (Adão at top)
- Colors match lines
- Clicking a node selects it; path to root lights up, others fade
- Pan/zoom works; minimap visible

Test the DAG: locate Salatiel node. It should have two incoming edges (Jeconias and Neri, one dashed). If edges cross badly, this is the known dagre DAG risk — acceptable for v1 seed; Task 15 will test with full data.

- [ ] **Step 4: Commit**

```bash
git add components/tree-view.tsx components/genealogy-app.tsx
git commit -m "feat: tree view with dagre layout and focus path"
```

---

### Task 11: Person panel + controversy panel

**Files:**
- Create: `components/person-panel.tsx`
- Create: `components/controversy-panel.tsx`
- Modify: `components/genealogy-app.tsx` (render panels when pessoaSelecionada != null)
- Update: `docs/fontes-controversia.md`

**Interfaces:**
- Consumes: `useGenealogy()`, `fetchVersiculo` from `lib/bible-api.ts`, `loadControversias` from `lib/data.ts`.
- Produces: side panels (Sheet) for person detail and controversy.

- [ ] **Step 1: Create components/person-panel.tsx**

```tsx
'use client'

import { useState } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { useGenealogy } from './genealogy-app'
import { fetchVersiculo } from '@/lib/bible-api'
import { LinhaBadge } from './linha-badge'
import { ExternalLink, AlertCircle } from 'lucide-react'

export function PersonPanel() {
  const { pessoas, estado, selecionarPessoa } = useGenealogy()
  const pessoa = pessoas.find(p => p.id === estado.pessoaSelecionada)
  const [versiculo, setVersiculo] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [erro, setErro] = useState<Record<string, boolean>>({})
  const [controversiaAberta, setControversiaAberta] = useState(false)

  if (!pessoa) return null

  const pai = pessoas.find(p => p.id === pessoa.pai)

  async function buscarVersiculo(ref: string) {
    if (versiculo[ref]) return
    setLoading(l => ({ ...l, [ref]: true }))
    setErro(e => ({ ...e, [ref]: false }))
    try {
      const text = await fetchVersiculo(ref)
      setVersiculo(v => ({ ...v, [ref]: text }))
    } catch {
      setErro(e => ({ ...e, [ref]: true }))
    } finally {
      setLoading(l => ({ ...l, [ref]: false }))
    }
  }

  return (
    <Sheet open onOpenChange={open => !open && selecionarPessoa(null)}>
      <SheetContent className="overflow-y-auto w-80">
        <SheetHeader>
          <SheetTitle>{pessoa.nome}</SheetTitle>
          {pessoa.nomeAlt?.length ? (
            <p className="text-sm text-muted-foreground">também: {pessoa.nomeAlt.join(', ')}</p>
          ) : null}
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <div className="flex gap-1 flex-wrap">
            {pessoa.linhas.map(l => <LinhaBadge key={l} linha={l} />)}
            {pessoa.opcional && (
              <span className="text-xs text-muted-foreground border rounded px-1">opcional</span>
            )}
          </div>

          {pai && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Pai</p>
              <button
                className="text-sm hover:underline"
                onClick={() => selecionarPessoa(pai.id)}
              >
                {pai.nome}
              </button>
              {pessoa.paiPorFonte && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  por Mateus: {pessoas.find(p => p.id === pessoa.paiPorFonte?.mateus)?.nome ?? '—'} ·{' '}
                  por Lucas: {pessoas.find(p => p.id === pessoa.paiPorFonte?.lucas)?.nome ?? '—'}
                </p>
              )}
            </div>
          )}

          {pessoa.mae && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Mãe</p>
              <p className="text-sm">{pessoa.mae}</p>
            </div>
          )}

          {pessoa.nota && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Nota</p>
              <p className="text-sm">{pessoa.nota}</p>
            </div>
          )}

          <Separator />

          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Referências</p>
            <div className="space-y-2">
              {pessoa.ref.map(ref => (
                <div key={ref} className="text-sm">
                  <div className="flex items-center justify-between">
                    <code className="text-xs bg-muted px-1 rounded">{ref}</code>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs"
                      onClick={() => buscarVersiculo(ref)}
                      disabled={loading[ref]}
                    >
                      {loading[ref] ? 'buscando...' : 'ver versículo'}
                    </Button>
                  </div>
                  {loading[ref] && (
                    <div className="mt-1 h-4 bg-muted rounded animate-pulse" />
                  )}
                  {versiculo[ref] && (
                    <p className="mt-1 text-xs text-muted-foreground italic">"{versiculo[ref]}"</p>
                  )}
                  {erro[ref] && (
                    <p className="mt-1 text-xs text-destructive">
                      Este versículo não foi encontrado nos nossos pergaminhos. Tente novamente.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {pessoa.controversia && (
            <>
              <Separator />
              <Button
                variant="outline"
                className="w-full gap-2"
                onClick={() => setControversiaAberta(true)}
              >
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Sobre esta divergência
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
```

- [ ] **Step 2: Create components/controversy-panel.tsx**

```tsx
'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import { loadControversias } from '@/lib/data'
import { ExternalLink } from 'lucide-react'

export function ControversyPanel({
  controversiaId,
  onClose,
}: {
  controversiaId: string
  onClose: () => void
}) {
  const controversia = loadControversias().find(c => c.id === controversiaId)
  if (!controversia) return null

  return (
    <Sheet open onOpenChange={open => !open && onClose()}>
      <SheetContent className="overflow-y-auto w-96">
        <SheetHeader>
          <SheetTitle className="text-base leading-tight">{controversia.titulo}</SheetTitle>
          <p className="text-xs text-muted-foreground">
            Posições apresentadas como interpretações — este aplicativo não toma partido.
          </p>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {controversia.posicoes.map((pos, i) => (
            <div key={i}>
              <h3 className="text-sm font-semibold">{pos.nome}</h3>
              <p className="text-sm text-muted-foreground mt-1">{pos.texto}</p>
              {pos.fontes.length > 0 && (
                <div className="flex flex-col gap-0.5 mt-1">
                  {pos.fontes.map(f => (
                    <a
                      key={f}
                      href={f.startsWith('http') ? f : undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary flex items-center gap-1 hover:underline"
                    >
                      {f.startsWith('http') ? <ExternalLink className="w-3 h-3" /> : null}
                      {f}
                    </a>
                  ))}
                </div>
              )}
              {i < controversia.posicoes.length - 1 && <Separator className="mt-3" />}
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
```

- [ ] **Step 3: Wire panels into genealogy-app.tsx**

Add imports and render below `<main>`:
```tsx
import { PersonPanel } from './person-panel'

// After </main>:
{estado.pessoaSelecionada && <PersonPanel />}
```

- [ ] **Step 4: Update docs/fontes-controversia.md**

Replace stub with actual sources:
```markdown
# Fontes — Controvérsia Mateus × Lucas

## Harmonizadoras
- GotQuestions PT: https://www.gotquestions.org/Portuguese/genealogia-Jesus.html
- Gospel Coalition: https://www.thegospelcoalition.org/essay/genealogy-of-jesus/
- Catholic Answers: https://www.catholic.com/tract/the-genealogy-of-jesus
- Answers in Genesis: https://answersingenesis.org/jesus/genealogy/

## Críticas/Acadêmicas
- Staseos: https://www.staseos.net/the-two-genealogies-of-jesus/
- Fábrica EBD: https://fabricaebd.com.br
- Logos Apologética: https://logosapologetica.com

## Fontes primárias patrísticas
- Júlio Africano (via Eusébio): https://www.ccel.org/ccel/eusebius/history.ii.vii.html
```

- [ ] **Step 5: Verify in browser**

Click any person → panel opens. Click "ver versículo" → skeleton shows → text appears. Click "Sobre esta divergência" on Davi or José → controversy panel opens with neutral positions. Closing panel via X button works.

- [ ] **Step 6: Commit**

```bash
git add components/person-panel.tsx components/controversy-panel.tsx components/genealogy-app.tsx docs/fontes-controversia.md
git commit -m "feat: person and controversy panels with on-demand verse fetch"
```

---

### Task 12: Comparison view

**Files:**
- Create: `components/comparison-view.tsx`
- Modify: `components/genealogy-app.tsx` (swap comparison placeholder)

**Interfaces:**
- Consumes: `useGenealogy()`, `buildNodes`, `buildEdges`, `layoutDagre`.
- Produces: two-column React Flow view (Mateus left, Lucas right) with bridge lines on shared nodes.

- [ ] **Step 1: Create components/comparison-view.tsx**

```tsx
'use client'

import { useMemo } from 'react'
import ReactFlow, { Background, Controls, type NodeTypes } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useGenealogy } from './genealogy-app'
import { buildNodes, buildEdges, layoutDagre } from '@/lib/graph'
import { PersonNode } from './person-node'
import type { PessoaNode } from '@/lib/types'

const nodeTypes: NodeTypes = { person: PersonNode }

const COLUMN_OFFSET = 600 // px gap between Mateus and Lucas columns

export function ComparisonView() {
  const { pessoas, estado, selecionarPessoa, toggleColapsar } = useGenealogy()

  const opts = {
    selecionado: estado.pessoaSelecionada,
    foco: estado.foco,
    colapsados: estado.colapsados,
    mostrarOpcionais: estado.mostrarOpcionais,
    filtroLinha: null,
  }

  // Build and layout each column independently
  const mateusNodes = useMemo(() => {
    const ns = buildNodes(pessoas.filter(p => p.linhas.includes('mateus') || p.linhas.includes('tronco')), { ...opts, filtroLinha: null })
    const es = buildEdges(pessoas, { ...opts, filtroLinha: 'mateus' })
    return layoutDagre(ns, es)
  }, [pessoas, opts])

  const lucasNodes = useMemo(() => {
    const ns = buildNodes(pessoas.filter(p => p.linhas.includes('lucas') || p.linhas.includes('tronco')), { ...opts, filtroLinha: null })
    const es = buildEdges(pessoas, { ...opts, filtroLinha: 'lucas' })
    // Offset Lucas column to the right
    return layoutDagre(ns, es).map((n: PessoaNode) => ({
      ...n,
      id: `lucas-${n.id}`,
      position: { x: n.position.x + COLUMN_OFFSET, y: n.position.y },
    }))
  }, [pessoas, opts])

  // Bridge edges for shared nodes (appear in both columns)
  const sharedIds = useMemo(() => {
    const mIds = new Set(mateusNodes.map(n => n.id))
    const lIds = new Set(lucasNodes.map(n => n.id.replace('lucas-', '')))
    return [...mIds].filter(id => lIds.has(id))
  }, [mateusNodes, lucasNodes])

  const bridgeEdges = useMemo(() => sharedIds.map(id => ({
    id: `bridge-${id}`,
    source: id,
    target: `lucas-${id}`,
    type: 'straight',
    label: 'mesmo indivíduo',
    labelStyle: { fontSize: 9 },
    style: { strokeDasharray: '4 3', stroke: '#94a3b8', strokeWidth: 1.5 },
    animated: false,
  })), [sharedIds])

  const allNodes = useMemo(() => [
    ...mateusNodes,
    ...lucasNodes,
  ].map(n => ({
    ...n,
    data: {
      ...n.data,
      onSelect: (id: string) => selecionarPessoa(id.replace('lucas-', '')),
      onToggleColapsar: (id: string) => toggleColapsar(id.replace('lucas-', '')),
    },
  })), [mateusNodes, lucasNodes, selecionarPessoa, toggleColapsar])

  return (
    <div className="w-full h-full relative">
      {/* Column headers */}
      <div className="absolute top-2 left-0 w-full flex pointer-events-none z-10" style={{ paddingLeft: 40 }}>
        <div className="w-[560px] text-center text-xs font-semibold" style={{ color: 'var(--color-mateus)' }}>
          Mateus (Mt 1:6–16)
        </div>
        <div className="text-center text-xs font-semibold" style={{ color: 'var(--color-lucas)' }}>
          Lucas (Lc 3:23–31)
        </div>
      </div>

      <ReactFlow
        nodes={allNodes}
        edges={bridgeEdges as never}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.05}
        maxZoom={2}
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
```

- [ ] **Step 2: Wire into genealogy-app.tsx**

```tsx
import { ComparisonView } from './comparison-view'

{estado.view === 'comparison' && <ComparisonView />}
```

- [ ] **Step 3: Verify in browser**

Click "Comparação". Expect: two columns, Mateus left (blue) and Lucas right (red), column labels, dashed bridge lines connecting Davi/Salatiel/Zorobabel/José/Jesus across columns with "mesmo indivíduo" label. Clicking a shared node opens PersonPanel.

- [ ] **Step 4: Commit**

```bash
git add components/comparison-view.tsx components/genealogy-app.tsx
git commit -m "feat: comparison view with dual-column layout and bridge lines for shared nodes"
```

---

### Task 13: Radial view

**Files:**
- Create: `components/radial-view.tsx`
- Modify: `components/genealogy-app.tsx` (swap radial placeholder)

**Interfaces:**
- Consumes: `useGenealogy()`, `layoutRadial` from `lib/graph.ts`, `buildEdges`, `PersonNode`.
- Produces: radial/sunburst React Flow view with Adão at center.

- [ ] **Step 1: Create components/radial-view.tsx**

```tsx
'use client'

import { useMemo } from 'react'
import ReactFlow, { Background, Controls, type NodeTypes } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useGenealogy } from './genealogy-app'
import { buildNodes, buildEdges, layoutRadial } from '@/lib/graph'
import { PersonNode } from './person-node'

const nodeTypes: NodeTypes = { person: PersonNode }

export function RadialView() {
  const { pessoas, estado, selecionarPessoa, toggleColapsar } = useGenealogy()

  const opts = {
    selecionado: estado.pessoaSelecionada,
    foco: estado.foco,
    colapsados: estado.colapsados,
    mostrarOpcionais: estado.mostrarOpcionais,
    filtroLinha: estado.filtroLinha,
  }

  const positions = useMemo(() => layoutRadial(pessoas, opts), [pessoas, opts])

  const nodes = useMemo(() => buildNodes(pessoas, opts).map(n => {
    const pos = positions.get(n.id)
    return {
      ...n,
      position: pos ?? { x: 0, y: 0 },
      data: {
        ...n.data,
        onSelect: selecionarPessoa,
        onToggleColapsar: toggleColapsar,
      },
    }
  }), [pessoas, opts, positions, selecionarPessoa, toggleColapsar])

  const edges = useMemo(() => buildEdges(pessoas, opts), [pessoas, opts])

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.1 }}
        minZoom={0.05}
        maxZoom={2}
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
```

- [ ] **Step 2: Wire into genealogy-app.tsx**

```tsx
import { RadialView } from './radial-view'

{estado.view === 'radial' && <RadialView />}
```

- [ ] **Step 3: Verify**

Click "Radial". Expect: Adão at center, descendants fanning outward in rings. Ismael branch and tribos should be visible as radial arms. Pan/zoom works.

- [ ] **Step 4: Commit**

```bash
git add components/radial-view.tsx components/genealogy-app.tsx
git commit -m "feat: radial view with polar layout"
```

---

### Task 14: Search bar + cross-cutting features

**Files:**
- Create: `components/search-bar.tsx`
- Modify: `components/genealogy-app.tsx` (add SearchBar to header)

**Interfaces:**
- Consumes: `useGenealogy()` → `setBusca`, `selecionarPessoa`, `toggleOpcionais`; `buscar` from `lib/data.ts`.
- Produces: global search input with dropdown results; auto-enables opcionais for optional matches.

- [ ] **Step 1: Create components/search-bar.tsx**

```tsx
'use client'

import { useRef, useState } from 'react'
import { useGenealogy } from './genealogy-app'
import { buscar } from '@/lib/data'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SearchBar() {
  const { pessoas, estado, setBusca, selecionarPessoa } = useGenealogy()
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const resultados = estado.busca
    ? buscar(estado.busca, pessoas).filter(p => !p.opcional || estado.mostrarOpcionais)
    : []

  function select(id: string) {
    selecionarPessoa(id)
    setBusca('')
    setOpen(false)
    inputRef.current?.blur()
  }

  return (
    <div className="relative ml-auto">
      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder="Buscar..."
          value={estado.busca}
          className="pl-7 h-8 w-48 text-sm"
          onChange={e => { setBusca(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
      </div>

      {open && resultados.length > 0 && (
        <div className="absolute top-full right-0 mt-1 w-56 bg-popover border rounded-md shadow-md z-50 overflow-hidden">
          {resultados.slice(0, 8).map(p => (
            <button
              key={p.id}
              className={cn(
                'w-full text-left px-3 py-2 text-sm hover:bg-muted flex items-center justify-between',
                p.opcional && 'text-muted-foreground',
              )}
              onMouseDown={() => select(p.id)}
            >
              <span>{p.nome}</span>
              {p.opcional && <span className="text-xs">opcional</span>}
            </button>
          ))}
          {resultados.length > 8 && (
            <p className="px-3 py-1 text-xs text-muted-foreground">
              +{resultados.length - 8} mais — refine a busca
            </p>
          )}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Add SearchBar to header in genealogy-app.tsx**

```tsx
import { SearchBar } from './search-bar'

// In header:
<header className="border-b px-4 py-2 flex items-center gap-2 flex-shrink-0">
  <span className="font-semibold text-sm mr-2">Genealogia Bíblica</span>
  {VIEWS.map(...)} {/* already in ViewSwitcher */}
  <SearchBar />
</header>
```

Actually ViewSwitcher owns the header. Move SearchBar into ViewSwitcher:

In `components/view-switcher.tsx`, add:
```tsx
import { SearchBar } from './search-bar'

// After the view buttons:
<div className="ml-auto">
  <SearchBar />
</div>
```

- [ ] **Step 3: Verify**

Type "Boaz" in search → dropdown shows Boaz → click → person panel opens and tree/radial highlights path. Type "cainã" with optional toggle off → Cainã LXX appears (toggle auto-enables), pessoa selected, shown in view.

- [ ] **Step 4: Commit**

```bash
git add components/search-bar.tsx components/view-switcher.tsx
git commit -m "feat: global search bar with auto-expand for optional nodes"
```

---

### Task 15: Complete dataset

**Files:**
- Modify: `data/genealogia.json` (add all missing branch nodes)

**Goal:** Fill in every person in Mateus (Mt 1:6-16) and Lucas (Lc 3:23-38) branches not yet in the seed.

**Nodes to add — Mateus branch** (between Salomão and Jeconias, gerações 34–45):

| id | nome | pai | geracao | ref |
|---|---|---|---|---|
| roboao | Roboão | salomao | 34 | MAT.1.7 |
| abias | Abias | roboao | 35 | MAT.1.7 |
| asa | Asa | abias | 36 | MAT.1.7 |
| josafate | Josafate | asa | 37 | MAT.1.8 |
| jerao | Jeorão | josafate | 38 | MAT.1.8 |
| uzias | Uzias | jerao | 39 | MAT.1.8 |
| jotao | Jotão | uzias | 40 | MAT.1.9 |
| acaz | Acaz | jotao | 41 | MAT.1.9 |
| ezequias | Ezequias | acaz | 42 | MAT.1.9 |
| manasses | Manassés | ezequias | 43 | MAT.1.10 |
| amom | Amom | manasses | 44 | MAT.1.10 |
| josias | Josias | amom | 45 | MAT.1.10 |

Set `jeconias.pai = "josias"`.

Nota em `uzias`: "Mateus omite Acazias, Joás e Amazias entre Jeorão e Uzias (esquema 14×14×14 — cf. Mt 1:17)".

**Nodes to add — Mateus branch** (between Abiúde and Jacó-mat, gerações 50–56):

| id | nome | pai | geracao | ref |
|---|---|---|---|---|
| eliaquim-mat | Eliaquim | abiude | 50 | MAT.1.13 |
| azor | Azor | eliaquim-mat | 51 | MAT.1.13 |
| sadoque | Sadoque | azor | 52 | MAT.1.14 |
| aquim | Aquim | sadoque | 53 | MAT.1.14 |
| eliude | Eliúde | aquim | 54 | MAT.1.14 |
| eleazar | Eleazar | eliude | 55 | MAT.1.15 |
| matam | Matã | eleazar | 56 | MAT.1.15 |

Set `jaco-mat.pai = "matam"`.

**Nodes to add — Lucas branch** (between Natã and Neri, gerações 34–51):

| id | nome | pai | geracao | ref |
|---|---|---|---|---|
| matata | Matatã | nata | 34 | LUK.3.31 |
| meleia | Meléia | matata | 35 | LUK.3.31 |
| mena | Menã | meleia | 36 | LUK.3.31 |
| eliaquim-lc | Eliaquim | mena | 37 | LUK.3.30 |
| jona | Jonã | eliaquim-lc | 38 | LUK.3.30 |
| jose-lc-jona | José | jona | 39 | LUK.3.30 |
| juda-lc | Judá | jose-lc-jona | 40 | LUK.3.30 |
| simeao-lc | Simeão | juda-lc | 41 | LUK.3.30 |
| levi-lc | Levi | simeao-lc | 42 | LUK.3.29 |
| matate-lc | Matate | levi-lc | 43 | LUK.3.29 |
| jorim | Jorim | matate-lc | 44 | LUK.3.29 |
| eliezer | Eliezer | jorim | 45 | LUK.3.29 |
| josue-lc | Josué | eliezer | 46 | LUK.3.29 |
| er | Er | josue-lc | 47 | LUK.3.28 |
| cosa | Cosã | er | 48 | LUK.3.28 |
| elmadam | Elmadam | cosa | 49 | LUK.3.28 |
| adi | Adi | elmadam | 50 | LUK.3.28 |
| melqui-lc | Melqui | adi | 51 | LUK.3.28 |

Set `neri.pai = "melqui-lc"`.

**Nodes to add — Lucas branch** (between Resa and Heli, gerações 56–72):

| id | nome | pai | geracao | ref |
|---|---|---|---|---|
| joana-lc | Joanã | resa | 56 | LUK.3.27 |
| juda-lc2 | Judá | joana-lc | 57 | LUK.3.26 |
| jose-lc2 | José | juda-lc2 | 58 | LUK.3.26 |
| simeao-lc2 | Simeão | jose-lc2 | 59 | LUK.3.26 |
| matate-lc2 | Matate | simeao-lc2 | 60 | LUK.3.26 |
| matatias-lc | Matatias | matate-lc2 | 61 | LUK.3.25 |
| maate | Maate | matatias-lc | 62 | LUK.3.25 |
| nagai | Nagai | maate | 63 | LUK.3.25 |
| esli | Esli | nagai | 64 | LUK.3.25 |
| naum-lc | Naum | esli | 65 | LUK.3.25 |
| amos-lc | Amós | naum-lc | 66 | LUK.3.25 |
| matatias-lc2 | Matatias | amos-lc | 67 | LUK.3.24 |
| jose-lc3 | José | matatias-lc2 | 68 | LUK.3.24 |
| janai | Janai | jose-lc3 | 69 | LUK.3.24 |
| melqui-lc2 | Melqui | janai | 70 | LUK.3.24 |
| levi-lc2 | Levi | melqui-lc2 | 71 | LUK.3.24 |
| matate-lc3 | Matate | levi-lc2 | 72 | LUK.3.24 |

Set `heli.pai = "matate-lc3"`.

- [ ] **Step 1: Add all nodes from tables above to `data/genealogia.json`**

Each node follows the pattern:
```json
{"id":"roboao","nome":"Roboão","pai":"salomao","linhas":["mateus"],"geracao":34,"ref":["MAT.1.7"]}
```

Use `"linhas":["lucas"]` for Lucas-branch nodes. All IDs must be lowercase ASCII slugs with no accents.

- [ ] **Step 2: Update pai references**

- `jeconias.pai` → `"josias"`
- `jaco-mat.pai` → `"matam"`
- `neri.pai` → `"melqui-lc"`
- `heli.pai` → `"matate-lc3"`

- [ ] **Step 3: Add nota to uzias**

```json
"nota": "Mateus omite Acazias, Joás e Amazias entre Jeorão e Uzias (esquema 14×14×14 — cf. Mt 1:17)"
```

- [ ] **Step 4: Verify**

```bash
npm run dev
```

Go to Tree view. Expect: full genealogy from Adão to Jesus visible. Mateus branch from Salomão to Jesus should have ~27 nodes. Lucas branch from Natã to Jesus should have ~43 nodes. Run `npm test` — all tests still pass.

- [ ] **Step 5: Commit**

```bash
git add data/genealogia.json
git commit -m "feat: complete dataset — full Mateus and Lucas branch nodes"
```

---

### Task 16: Accessibility + responsive polish

**Files:**
- Modify: `app/globals.css` (reduced motion)
- Modify: `components/genealogy-app.tsx` (responsive layout)
- Modify: `components/view-switcher.tsx` (mobile: default to table)

**Interfaces:**
- No new interfaces — hardening pass only.

- [ ] **Step 1: Add prefers-reduced-motion to globals.css**

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
  .react-flow__edge-path {
    animation: none !important;
  }
}
```

- [ ] **Step 2: Default to table on mobile in genealogy-app.tsx**

In the `useState` initializer for `estado`, update the `view` default:
```ts
view: (params.get('view') as View) ?? (
  typeof window !== 'undefined' && window.innerWidth < 768 ? 'table' : 'tree'
),
```

- [ ] **Step 3: Make header wrap on mobile in view-switcher.tsx**

```tsx
<header className="border-b px-3 py-2 flex flex-wrap items-center gap-2">
```

- [ ] **Step 4: Run Lighthouse audit**

```bash
npm run build && npm run start
```

Open Chrome DevTools → Lighthouse → Accessibility. Target: ≥ 90. Fix any flagged issues (missing `aria-label` on icon buttons, insufficient color contrast, missing focus indicators).

Common fixes:
- Add `aria-label` to icon-only buttons (`<Button aria-label="Fechar painel">`)
- Ensure table cells have visible focus ring (`focus-visible:ring-2`)

- [ ] **Step 5: Final test run**

```bash
npm test
npm run build
npm run lint
```

All must pass.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: accessibility polish, responsive defaults, reduced motion support"
```

---

## Self-Review

**Spec coverage check:**

| Spec requirement | Task |
|---|---|
| 4 visualizations (tree, comparison, radial, table) | Tasks 8, 10, 12, 13 |
| Focus/path (acender caminho) | Tasks 7, 10 (via foco state + node opacity) |
| Colapsar galhos | Types in Task 2; toggleColapsar in Task 7; PersonNode colapse button Task 9 |
| Busca global + auto-toggle opcional | Tasks 7, 14 |
| Filtro por linha | Tasks 7, 8 |
| Deep-link via URL query params | Task 7 |
| Painel de pessoa + versículo sob demanda | Task 11 |
| Painel de controvérsia (neutro) | Task 11 |
| Toggle nós opcionais (Cainã LXX) | Tasks 3, 7, 8, 14 |
| Tradução ARA (verificar ID) | Task 6 Step 1 |
| Galho Ismael (12 filhos diretos) | Task 3 |
| 12 tribos (11 filhos de Jacó além de Judá) | Task 3 |
| Salatiel/Zorobabel compartilhados (paiPorFonte) | Tasks 3, 5 |
| José paiPorFonte | Tasks 3, 5, 11 |
| Cainã LXX opcional | Tasks 3, 5, 7 |
| Omissões de Mateus em nota | Task 15 |
| Oxlint substituindo ESLint | Task 1 |
| Acessibilidade Lighthouse ≥ 90 | Task 16 |
| Responsivo (tabela como fallback mobile) | Tasks 8, 16 |
| Cores via tokens CSS (não hardcoded) | Tasks 1, 9 |
| fontes-controversia.md | Task 11 |
| Sem localStorage | Tasks 7 (URL apenas) |
| Full dataset (todos nós Mateus + Lucas) | Task 15 |

**Gap check:** The comparison view bridge line uses `tipo: 'straight'` on edges which requires the `straight` edge type from React Flow. Verify `@xyflow/react` v12 supports this — if not, use default edge type with `style={{ strokeDasharray: '4 3' }}`.

**Type consistency:** `paiPorFonte` is `{ mateus?: string; lucas?: string }` — matches uses in Tasks 3, 5, 11. `BuildOptions` defined in Task 2, consumed in Tasks 5, 10, 12, 13. `PessoaNodeData.onSelect` signature is `(id: string) => void` — matches `selecionarPessoa` in Task 7.
