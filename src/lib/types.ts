export interface PositionData {
  id: string
  fen: string
  move1: string
  move2: string
  correctMoves: string[] // legacy drill data; empty for positions created as FEN + description
  description: string | null
  label: string | null
  boardOrientation: "auto" | "white" | "black"
  createdAt: string
}

export interface OpeningData {
  id: string
  name: string
  eco?: string
  fen: string
  moves: string[] | null
}

export interface LineNode {
  id: string
  move: string
  fen: string
  annotation?: string
  positionId?: string
  transposeLineId?: string
  children: LineNode[]
}

export interface LineData {
  id: string
  label: string | null
  labelAuto: boolean
  startFen: string
  tree: LineNode[]
  boardOrientation: "white" | "black"
  createdAt: string
  updatedAt: string
}

export interface ReviewMove {
  move: string
  fen: string
}

export interface ReviewItemData {
  id: string
  label: string | null
  startFen: string
  moves: ReviewMove[]
  orientation: "white" | "black"
  lineId: string | null
  createdAt: string
}
