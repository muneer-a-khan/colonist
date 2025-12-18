// Catan Board Generator
// Creates a proper hexagonal grid with vertices and edges

import { HexTile, Vertex, Edge, Harbor, TerrainType, ResourceType } from './types'

// Hex geometry constants - MUST MATCH CatanBoard.tsx
const HEX_SIZE = 70 // radius from center to vertex
const HEX_WIDTH = HEX_SIZE * 2
const HEX_HEIGHT = Math.sqrt(3) * HEX_SIZE
const HORIZ_SPACING = HEX_SIZE * 1.5
const VERT_SPACING = HEX_HEIGHT

// Board center offset - MUST MATCH CatanBoard.tsx
const BOARD_CENTER_X = 450
const BOARD_CENTER_Y = 400

// Standard Catan layout - cube coordinates (q, r, s where q + r + s = 0)
// Arranged in spiral from center
const HEX_POSITIONS: { q: number; r: number; s: number }[] = [
  // Center
  { q: 0, r: 0, s: 0 },
  // Ring 1 (6 hexes)
  { q: 1, r: -1, s: 0 },
  { q: 1, r: 0, s: -1 },
  { q: 0, r: 1, s: -1 },
  { q: -1, r: 1, s: 0 },
  { q: -1, r: 0, s: 1 },
  { q: 0, r: -1, s: 1 },
  // Ring 2 (12 hexes)
  { q: 2, r: -2, s: 0 },
  { q: 2, r: -1, s: -1 },
  { q: 2, r: 0, s: -2 },
  { q: 1, r: 1, s: -2 },
  { q: 0, r: 2, s: -2 },
  { q: -1, r: 2, s: -1 },
  { q: -2, r: 2, s: 0 },
  { q: -2, r: 1, s: 1 },
  { q: -2, r: 0, s: 2 },
  { q: -1, r: -1, s: 2 },
  { q: 0, r: -2, s: 2 },
  { q: 1, r: -2, s: 1 },
]

// Standard terrain distribution for beginner setup
const TERRAIN_DISTRIBUTION: TerrainType[] = [
  'desert',    // center
  'hills', 'pasture', 'mountains', 'fields', 'forest', 'pasture',
  'forest', 'fields', 'mountains', 'hills', 'pasture', 'fields',
  'forest', 'hills', 'pasture', 'mountains', 'forest', 'fields'
]

// Standard number token distribution (spiral placement avoiding desert)
const NUMBER_TOKENS = [5, 2, 6, 3, 8, 10, 9, 12, 11, 4, 8, 10, 9, 4, 5, 6, 3, 11]

// Harbor configurations (9 harbors)
const HARBOR_CONFIGS: { vertices: [number, number]; type: '3:1' | '2:1'; resource: ResourceType | null }[] = [
  { vertices: [0, 1], type: '3:1', resource: null },
  { vertices: [2, 3], type: '2:1', resource: 'grain' },
  { vertices: [4, 5], type: '2:1', resource: 'ore' },
  { vertices: [7, 8], type: '3:1', resource: null },
  { vertices: [10, 11], type: '2:1', resource: 'wool' },
  { vertices: [13, 14], type: '3:1', resource: null },
  { vertices: [16, 17], type: '2:1', resource: 'brick' },
  { vertices: [19, 20], type: '3:1', resource: null },
  { vertices: [22, 23], type: '2:1', resource: 'lumber' },
]

// Convert cube coordinates to pixel position for POINTY-TOP hexagons
function cubeToPixel(q: number, r: number): { x: number; y: number } {
  // Pointy-top hex layout formula
  const x = BOARD_CENTER_X + HEX_SIZE * Math.sqrt(3) * (q + r / 2)
  const y = BOARD_CENTER_Y + HEX_SIZE * (3 / 2) * r
  return { x, y }
}

// Get the 6 vertices of a pointy-top hexagon
function getHexVertices(centerX: number, centerY: number): { x: number; y: number }[] {
  const vertices = []
  for (let i = 0; i < 6; i++) {
    // Pointy-top hexagon: vertices at 30°, 90°, 150°, 210°, 270°, 330°
    // This gives vertical edges on left and right sides
    const angle = (Math.PI / 180) * (60 * i + 30)
    vertices.push({
      x: centerX + HEX_SIZE * Math.cos(angle),
      y: centerY + HEX_SIZE * Math.sin(angle)
    })
  }
  return vertices
}

// Round to avoid floating point issues
function roundCoord(n: number): number {
  return Math.round(n * 100) / 100
}

// Create unique vertex ID from position
function vertexId(x: number, y: number): string {
  return `v_${roundCoord(x)}_${roundCoord(y)}`
}

// Create unique edge ID from two vertex positions
function edgeId(v1: string, v2: string): string {
  return [v1, v2].sort().join('__')
}

export function generateBoard(): {
  hexes: HexTile[]
  vertices: Record<string, Vertex>
  edges: Record<string, Edge>
  harbors: Harbor[]
} {
  const hexes: HexTile[] = []
  const verticesMap: Record<string, Vertex> = {}
  const edgesMap: Record<string, Edge> = {}
  
  let numberTokenIndex = 0
  
  // Create hexes and collect vertices/edges
  HEX_POSITIONS.forEach((pos, hexIndex) => {
    const { x: centerX, y: centerY } = cubeToPixel(pos.q, pos.r)
    const terrain = TERRAIN_DISTRIBUTION[hexIndex]
    
    // Get number token (skip desert)
    let numberToken: number | null = null
    if (terrain !== 'desert') {
      numberToken = NUMBER_TOKENS[numberTokenIndex]
      numberTokenIndex++
    }
    
    const hex: HexTile = {
      id: hexIndex,
      type: terrain,
      number: numberToken,
      hasRobber: terrain === 'desert', // Robber starts on desert
      q: pos.q,
      r: pos.r,
      s: pos.s,
      x: roundCoord(centerX),
      y: roundCoord(centerY)
    }
    hexes.push(hex)
    
    // Get vertices of this hex
    const hexVerts = getHexVertices(centerX, centerY)
    
    // Add vertices
    hexVerts.forEach((v, i) => {
      const vid = vertexId(v.x, v.y)
      if (!verticesMap[vid]) {
        verticesMap[vid] = {
          id: vid,
          hexes: [],
          x: roundCoord(v.x),
          y: roundCoord(v.y),
          building: { type: null, playerId: null, color: null }
        }
      }
      if (!verticesMap[vid].hexes.includes(hexIndex)) {
        verticesMap[vid].hexes.push(hexIndex)
      }
    })
    
    // Add edges (connecting adjacent vertices)
    for (let i = 0; i < 6; i++) {
      const v1 = hexVerts[i]
      const v2 = hexVerts[(i + 1) % 6]
      const vid1 = vertexId(v1.x, v1.y)
      const vid2 = vertexId(v2.x, v2.y)
      const eid = edgeId(vid1, vid2)
      
      if (!edgesMap[eid]) {
        edgesMap[eid] = {
          id: eid,
          vertices: [vid1, vid2],
          hexes: [],
          x1: roundCoord(v1.x),
          y1: roundCoord(v1.y),
          x2: roundCoord(v2.x),
          y2: roundCoord(v2.y),
          road: { playerId: null, color: null }
        }
      }
      if (!edgesMap[eid].hexes.includes(hexIndex)) {
        edgesMap[eid].hexes.push(hexIndex)
      }
    }
  })
  
  // Get all vertices as array sorted by position (for harbor assignment)
  const allVertices = Object.values(verticesMap)
  
  // Find outer vertices (those adjacent to only 1 or 2 hexes)
  const outerVertices = allVertices.filter(v => v.hexes.length < 3)
    .sort((a, b) => {
      // Sort by angle from center
      const angleA = Math.atan2(a.y - BOARD_CENTER_Y, a.x - BOARD_CENTER_X)
      const angleB = Math.atan2(b.y - BOARD_CENTER_Y, b.x - BOARD_CENTER_X)
      return angleA - angleB
    })
  
  // Create harbors positioned around the board - FURTHER OUT
  const harbors: Harbor[] = []
  const harborPositions = [
    { angle: -150, type: '3:1' as const, resource: null },
    { angle: -110, type: '2:1' as const, resource: 'grain' as ResourceType },
    { angle: -70, type: '2:1' as const, resource: 'ore' as ResourceType },
    { angle: -30, type: '3:1' as const, resource: null },
    { angle: 10, type: '2:1' as const, resource: 'wool' as ResourceType },
    { angle: 50, type: '3:1' as const, resource: null },
    { angle: 90, type: '2:1' as const, resource: 'brick' as ResourceType },
    { angle: 130, type: '3:1' as const, resource: null },
    { angle: 170, type: '2:1' as const, resource: 'lumber' as ResourceType },
  ]
  
  harborPositions.forEach((config, index) => {
    const angle = (config.angle * Math.PI) / 180
    const radius = 340 // On the outer dotted circle - completely separate from hexagons
    
    // Find two adjacent outer vertices near this position
    const harborX = BOARD_CENTER_X + radius * Math.cos(angle)
    const harborY = BOARD_CENTER_Y + radius * Math.sin(angle)
    
    // Find closest outer vertices
    const nearbyVertices = outerVertices
      .map(v => ({
        v,
        dist: Math.sqrt((v.x - harborX) ** 2 + (v.y - harborY) ** 2)
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 2)
    
    harbors.push({
      id: index,
      type: config.type,
      resource: config.resource,
      vertices: [nearbyVertices[0]?.v.id || '', nearbyVertices[1]?.v.id || ''],
      x: roundCoord(harborX),
      y: roundCoord(harborY),
      rotation: config.angle + 90
    })
  })
  
  return { hexes, vertices: verticesMap, edges: edgesMap, harbors }
}

// Get vertices adjacent to a vertex (for distance rule)
export function getAdjacentVertices(vertexId: string, edges: Record<string, Edge>): string[] {
  const adjacent: string[] = []
  Object.values(edges).forEach(edge => {
    if (edge.vertices[0] === vertexId) adjacent.push(edge.vertices[1])
    if (edge.vertices[1] === vertexId) adjacent.push(edge.vertices[0])
  })
  return adjacent
}

// Check if placement is valid (distance rule: no adjacent settlements)
export function isValidSettlementPlacement(
  vertexId: string,
  vertices: Record<string, Vertex>,
  edges: Record<string, Edge>,
  playerId: string,
  isSetupPhase: boolean
): boolean {
  const vertex = vertices[vertexId]
  if (!vertex || vertex.building.type) return false
  
  // Distance rule: no adjacent settlements/cities
  const adjacent = getAdjacentVertices(vertexId, edges)
  for (const adjId of adjacent) {
    if (vertices[adjId]?.building.type) return false
  }
  
  // During setup, can place anywhere valid
  if (isSetupPhase) return true
  
  // After setup, must be connected to own road
  for (const edge of Object.values(edges)) {
    if (edge.vertices.includes(vertexId) && edge.road.playerId === playerId) {
      return true
    }
  }
  
  return false
}

// Check if road placement is valid
export function isValidRoadPlacement(
  edgeId: string,
  edges: Record<string, Edge>,
  vertices: Record<string, Vertex>,
  playerId: string,
  isSetupPhase: boolean,
  justPlacedSettlement?: string
): boolean {
  const edge = edges[edgeId]
  if (!edge || edge.road.playerId) return false
  
  // During setup, must connect to just-placed settlement
  if (isSetupPhase && justPlacedSettlement) {
    return edge.vertices.includes(justPlacedSettlement)
  }
  
  // Must connect to own settlement/city or own road
  for (const vId of edge.vertices) {
    const vertex = vertices[vId]
    if (vertex?.building.playerId === playerId) return true
    
    // Check if connected to own road
    for (const otherEdge of Object.values(edges)) {
      if (otherEdge.id !== edgeId && 
          otherEdge.vertices.includes(vId) && 
          otherEdge.road.playerId === playerId) {
        // But can't pass through opponent's settlement
        if (vertex?.building.playerId && vertex.building.playerId !== playerId) {
          continue
        }
        return true
      }
    }
  }
  
  return false
}

// Calculate longest road for a player
export function calculateLongestRoad(
  playerId: string,
  edges: Record<string, Edge>,
  vertices: Record<string, Vertex>
): number {
  const playerEdges = Object.values(edges).filter(e => e.road.playerId === playerId)
  if (playerEdges.length === 0) return 0
  
  let maxLength = 0
  
  // Build adjacency list
  const adjacency: Record<string, string[]> = {}
  for (const edge of playerEdges) {
    const [v1, v2] = edge.vertices
    if (!adjacency[v1]) adjacency[v1] = []
    if (!adjacency[v2]) adjacency[v2] = []
    adjacency[v1].push(v2)
    adjacency[v2].push(v1)
  }
  
  // DFS from each vertex
  function dfs(current: string, visited: Set<string>): number {
    let max = 0
    for (const neighbor of adjacency[current] || []) {
      const edgeKey = [current, neighbor].sort().join('__')
      if (visited.has(edgeKey)) continue
      
      // Check if blocked by opponent's settlement
      const vertex = vertices[neighbor]
      if (vertex?.building.playerId && vertex.building.playerId !== playerId) {
        continue
      }
      
      visited.add(edgeKey)
      max = Math.max(max, 1 + dfs(neighbor, visited))
      visited.delete(edgeKey)
    }
    return max
  }
  
  // Start from each vertex in the road network
  for (const vertex of Object.keys(adjacency)) {
    maxLength = Math.max(maxLength, dfs(vertex, new Set()))
  }
  
  return maxLength
}

