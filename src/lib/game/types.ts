// Catan Game Types based on official rules

export type ResourceType = 'lumber' | 'brick' | 'wool' | 'grain' | 'ore'
export type TerrainType = 'forest' | 'hills' | 'pasture' | 'fields' | 'mountains' | 'desert'

export type PlayerColor = 'RED' | 'BLUE' | 'GREEN' | 'YELLOW' | 'PURPLE' | 'CYAN' | 'ORANGE' | 'PINK'

export interface Resources {
  lumber: number
  brick: number
  wool: number
  grain: number
  ore: number
}

export interface HexTile {
  id: number
  type: TerrainType
  number: number | null // null for desert
  hasRobber: boolean
  // Cube coordinates for hex grid
  q: number
  r: number
  s: number
  // Pixel coordinates for rendering
  x: number
  y: number
}

export interface Vertex {
  id: string
  // Adjacent hex IDs
  hexes: number[]
  // Position for rendering
  x: number
  y: number
  // Building info
  building: {
    type: 'settlement' | 'city' | null
    playerId: string | null
    color: PlayerColor | null
  }
}

export interface Edge {
  id: string
  // Adjacent vertices
  vertices: [string, string]
  // Adjacent hex IDs
  hexes: number[]
  // Position for rendering
  x1: number
  y1: number
  x2: number
  y2: number
  // Road info
  road: {
    playerId: string | null
    color: PlayerColor | null
  }
}

export interface Harbor {
  id: number
  type: '3:1' | '2:1'
  resource: ResourceType | null // null for 3:1 generic
  // Adjacent vertices where ships dock
  vertices: [string, string]
  // Position for rendering
  x: number
  y: number
  rotation: number
}

export interface DevCard {
  type: 'knight' | 'road_building' | 'year_of_plenty' | 'monopoly' | 'victory_point'
  victoryPointName?: string // For VP cards: Chapel, Library, etc.
}

export interface Player {
  id: string
  username: string
  avatarUrl: string | null
  color: PlayerColor
  resources: Resources
  devCards: DevCard[]
  knightsPlayed: number
  victoryPoints: number // visible + hidden
  longestRoadLength: number
  isConnected: boolean
}

export interface GameState {
  // Board
  hexes: HexTile[]
  vertices: Record<string, Vertex>
  edges: Record<string, Edge>
  harbors: Harbor[]
  
  // Players
  players: Player[]
  currentPlayerIndex: number
  turnPhase: 'roll' | 'main' | 'robber' | 'discard' | 'trade' | 'build'
  
  // Special cards
  longestRoadHolder: string | null // player ID
  largestArmyHolder: string | null // player ID
  
  // Game state
  lastDiceRoll: [number, number] | null
  robberPosition: number // hex ID
  devCardDeck: DevCard[]
  turnNumber: number
  
  // Setup phase
  isSetupPhase: boolean
  setupRound: 1 | 2
  
  // Trade state
  pendingTrade: {
    fromPlayerId: string
    toPlayerId: string | null // null = bank/harbor
    offering: Partial<Resources>
    requesting: Partial<Resources>
  } | null
}

// Terrain produces resources
export const TERRAIN_RESOURCES: Record<TerrainType, ResourceType | null> = {
  forest: 'lumber',
  hills: 'brick',
  pasture: 'wool',
  fields: 'grain',
  mountains: 'ore',
  desert: null
}

// Number token probabilities (dots)
export const NUMBER_PROBABILITIES: Record<number, number> = {
  2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1
}

// Building costs
export const BUILDING_COSTS = {
  road: { lumber: 1, brick: 1, wool: 0, grain: 0, ore: 0 },
  settlement: { lumber: 1, brick: 1, wool: 1, grain: 1, ore: 0 },
  city: { lumber: 0, brick: 0, wool: 0, grain: 2, ore: 3 },
  devCard: { lumber: 0, brick: 0, wool: 1, grain: 1, ore: 1 }
}

// Player piece limits
export const PIECE_LIMITS = {
  roads: 15,
  settlements: 5,
  cities: 4
}

