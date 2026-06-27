import type { Node, Edge } from '@xyflow/react'

export type Linha = 'tronco' | 'mateus' | 'lucas' | 'galho-ismael' | 'tribos'

export type Pessoa = {
  id: string
  nome: string
  nomeAlt?: string[]
  pai?: string | null
  paiPorFonte?: { mateus?: string; lucas?: string }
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
}

// & Record<string, unknown> required by @xyflow/react Node constraint
export type PessoaNode = Node<PessoaNodeData & Record<string, unknown>, 'person'>
export type PessoaEdge = Edge<{ linha: Linha; tipo: 'primary' | 'alternate' }>

export type BuildOptions = {
  selecionado: string | null
  foco: string[]
  colapsados: Set<string>
  mostrarOpcionais: boolean
  filtroLinha: Linha | null
}
