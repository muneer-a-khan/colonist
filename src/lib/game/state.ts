// Catan Game State Management

import {
  GameState,
  Player,
  Resources,
  DevCard,
  PlayerColor,
  TERRAIN_RESOURCES,
  BUILDING_COSTS,
  PIECE_LIMITS
} from './types'
import {
  generateBoard,
  isValidSettlementPlacement,
  isValidRoadPlacement,
  calculateLongestRoad,
  getAdjacentVertices
} from './board'

// Initialize a new game
export function initializeGame(playerConfigs: {
  id: string
  username: string
  avatarUrl: string | null
  color: PlayerColor
}[]): GameState {
  const { hexes, vertices, edges, harbors } = generateBoard()
  
  // Create development card deck
  const devCardDeck: DevCard[] = [
    // 14 Knight cards
    ...Array(14).fill({ type: 'knight' as const }),
    // 5 Victory Point cards
    { type: 'victory_point' as const, victoryPointName: 'Chapel' },
    { type: 'victory_point' as const, victoryPointName: 'Library' },
    { type: 'victory_point' as const, victoryPointName: 'Market' },
    { type: 'victory_point' as const, victoryPointName: 'Great Hall' },
    { type: 'victory_point' as const, victoryPointName: 'University' },
    // 2 Road Building cards
    { type: 'road_building' as const },
    { type: 'road_building' as const },
    // 2 Year of Plenty cards
    { type: 'year_of_plenty' as const },
    { type: 'year_of_plenty' as const },
    // 2 Monopoly cards
    { type: 'monopoly' as const },
    { type: 'monopoly' as const },
  ]
  
  // Shuffle deck
  for (let i = devCardDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[devCardDeck[i], devCardDeck[j]] = [devCardDeck[j], devCardDeck[i]]
  }
  
  // Create players
  const players: Player[] = playerConfigs.map(config => ({
    id: config.id,
    username: config.username,
    avatarUrl: config.avatarUrl,
    color: config.color,
    resources: { lumber: 0, brick: 0, wool: 0, grain: 0, ore: 0 },
    devCards: [],
    knightsPlayed: 0,
    victoryPoints: 0,
    longestRoadLength: 0,
    isConnected: true
  }))
  
  // Find desert hex for robber
  const desertHex = hexes.find(h => h.type === 'desert')
  
  return {
    hexes,
    vertices,
    edges,
    harbors,
    players,
    currentPlayerIndex: 0,
    turnPhase: 'roll',
    longestRoadHolder: null,
    largestArmyHolder: null,
    lastDiceRoll: null,
    robberPosition: desertHex?.id ?? 0,
    devCardDeck,
    turnNumber: 1,
    isSetupPhase: true,
    setupRound: 1,
    pendingTrade: null
  }
}

// Roll dice and distribute resources
export function rollDice(state: GameState): GameState {
  const die1 = Math.floor(Math.random() * 6) + 1
  const die2 = Math.floor(Math.random() * 6) + 1
  const total = die1 + die2
  
  const newState = { ...state, lastDiceRoll: [die1, die2] as [number, number] }
  
  if (total === 7) {
    // Check if any player has more than 7 cards
    const needsDiscard = state.players.some(p => 
      Object.values(p.resources).reduce((a, b) => a + b, 0) > 7
    )
    newState.turnPhase = needsDiscard ? 'discard' : 'robber'
  } else {
    // Distribute resources
    newState.players = state.players.map(player => {
      const newResources = { ...player.resources }
      
      // Find all vertices with this player's buildings
      Object.values(state.vertices).forEach(vertex => {
        if (vertex.building.playerId === player.id) {
          // Check each adjacent hex
          vertex.hexes.forEach(hexId => {
            const hex = state.hexes[hexId]
            if (hex.number === total && !hex.hasRobber) {
              const resource = TERRAIN_RESOURCES[hex.type]
              if (resource) {
                const amount = vertex.building.type === 'city' ? 2 : 1
                newResources[resource] += amount
              }
            }
          })
        }
      })
      
      return { ...player, resources: newResources }
    })
    newState.turnPhase = 'main'
  }
  
  return newState
}

// Discard cards when rolling 7
export function discardCards(
  state: GameState,
  playerId: string,
  toDiscard: Partial<Resources>
): GameState {
  const playerIndex = state.players.findIndex(p => p.id === playerId)
  if (playerIndex === -1) return state
  
  const player = state.players[playerIndex]
  const totalResources = Object.values(player.resources).reduce((a, b) => a + b, 0)
  const discardAmount = Object.values(toDiscard).reduce((a, b) => a + (b || 0), 0)
  
  // Must discard half (rounded down)
  if (discardAmount !== Math.floor(totalResources / 2)) return state
  
  const newResources = { ...player.resources }
  for (const [resource, amount] of Object.entries(toDiscard)) {
    if (amount && newResources[resource as keyof Resources] >= amount) {
      newResources[resource as keyof Resources] -= amount
    }
  }
  
  const newPlayers = [...state.players]
  newPlayers[playerIndex] = { ...player, resources: newResources }
  
  // Check if all players have discarded
  const allDiscarded = newPlayers.every(p => 
    Object.values(p.resources).reduce((a, b) => a + b, 0) <= 7
  )
  
  return {
    ...state,
    players: newPlayers,
    turnPhase: allDiscarded ? 'robber' : 'discard'
  }
}

// Move robber
export function moveRobber(
  state: GameState,
  hexId: number,
  stealFromPlayerId?: string
): GameState {
  // Can't place on desert or same spot
  const targetHex = state.hexes[hexId]
  if (!targetHex || targetHex.type === 'desert' || hexId === state.robberPosition) {
    return state
  }
  
  // Update robber position
  const newHexes = state.hexes.map(hex => ({
    ...hex,
    hasRobber: hex.id === hexId
  }))
  
  let newPlayers = state.players
  
  // Steal from player if specified
  if (stealFromPlayerId) {
    const victimIndex = state.players.findIndex(p => p.id === stealFromPlayerId)
    const thiefIndex = state.currentPlayerIndex
    
    if (victimIndex !== -1 && victimIndex !== thiefIndex) {
      const victim = state.players[victimIndex]
      const thief = state.players[thiefIndex]
      
      // Get victim's resources
      const victimResources = Object.entries(victim.resources)
        .filter(([_, count]) => count > 0)
      
      if (victimResources.length > 0) {
        // Steal random resource
        const [stolenResource] = victimResources[
          Math.floor(Math.random() * victimResources.length)
        ]
        
        newPlayers = state.players.map((p, i) => {
          if (i === victimIndex) {
            return {
              ...p,
              resources: {
                ...p.resources,
                [stolenResource]: p.resources[stolenResource as keyof Resources] - 1
              }
            }
          }
          if (i === thiefIndex) {
            return {
              ...p,
              resources: {
                ...p.resources,
                [stolenResource]: p.resources[stolenResource as keyof Resources] + 1
              }
            }
          }
          return p
        })
      }
    }
  }
  
  return {
    ...state,
    hexes: newHexes,
    robberPosition: hexId,
    players: newPlayers,
    turnPhase: 'main'
  }
}

// Build settlement
export function buildSettlement(
  state: GameState,
  vertexId: string,
  playerId: string
): GameState {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return state
  
  // Check if valid placement
  if (!isValidSettlementPlacement(vertexId, state.vertices, state.edges, playerId, state.isSetupPhase)) {
    return state
  }
  
  // Check resources (not during setup)
  if (!state.isSetupPhase) {
    const cost = BUILDING_COSTS.settlement
    if (!hasResources(player.resources, cost)) return state
  }
  
  // Count existing settlements
  const settlementCount = Object.values(state.vertices)
    .filter(v => v.building.playerId === playerId && v.building.type === 'settlement')
    .length
  if (settlementCount >= PIECE_LIMITS.settlements) return state
  
  // Place settlement
  const newVertices = { ...state.vertices }
  newVertices[vertexId] = {
    ...state.vertices[vertexId],
    building: { type: 'settlement', playerId, color: player.color }
  }
  
  // Deduct resources (not during setup)
  let newPlayers = state.players
  if (!state.isSetupPhase) {
    newPlayers = state.players.map(p => {
      if (p.id === playerId) {
        return {
          ...p,
          resources: subtractResources(p.resources, BUILDING_COSTS.settlement),
          victoryPoints: p.victoryPoints + 1
        }
      }
      return p
    })
  } else {
    // During setup round 2, give resources from adjacent hexes
    if (state.setupRound === 2) {
      const vertex = state.vertices[vertexId]
      const resourceGain: Partial<Resources> = {}
      vertex.hexes.forEach(hexId => {
        const hex = state.hexes[hexId]
        const resource = TERRAIN_RESOURCES[hex.type]
        if (resource) {
          resourceGain[resource] = (resourceGain[resource] || 0) + 1
        }
      })
      newPlayers = state.players.map(p => {
        if (p.id === playerId) {
          return {
            ...p,
            resources: addResources(p.resources, resourceGain),
            victoryPoints: p.victoryPoints + 1
          }
        }
        return p
      })
    } else {
      newPlayers = state.players.map(p => {
        if (p.id === playerId) {
          return { ...p, victoryPoints: p.victoryPoints + 1 }
        }
        return p
      })
    }
  }
  
  return { ...state, vertices: newVertices, players: newPlayers }
}

// Build city (upgrade settlement)
export function buildCity(
  state: GameState,
  vertexId: string,
  playerId: string
): GameState {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return state
  
  const vertex = state.vertices[vertexId]
  if (!vertex || vertex.building.type !== 'settlement' || vertex.building.playerId !== playerId) {
    return state
  }
  
  // Check resources
  if (!hasResources(player.resources, BUILDING_COSTS.city)) return state
  
  // Count existing cities
  const cityCount = Object.values(state.vertices)
    .filter(v => v.building.playerId === playerId && v.building.type === 'city')
    .length
  if (cityCount >= PIECE_LIMITS.cities) return state
  
  // Upgrade to city
  const newVertices = { ...state.vertices }
  newVertices[vertexId] = {
    ...vertex,
    building: { ...vertex.building, type: 'city' }
  }
  
  // Deduct resources and add VP
  const newPlayers = state.players.map(p => {
    if (p.id === playerId) {
      return {
        ...p,
        resources: subtractResources(p.resources, BUILDING_COSTS.city),
        victoryPoints: p.victoryPoints + 1 // +1 because settlement was already 1 VP
      }
    }
    return p
  })
  
  return { ...state, vertices: newVertices, players: newPlayers }
}

// Build road
export function buildRoad(
  state: GameState,
  edgeId: string,
  playerId: string,
  justPlacedSettlement?: string
): GameState {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return state
  
  // Check if valid placement
  if (!isValidRoadPlacement(edgeId, state.edges, state.vertices, playerId, state.isSetupPhase, justPlacedSettlement)) {
    return state
  }
  
  // Check resources (not during setup)
  if (!state.isSetupPhase) {
    if (!hasResources(player.resources, BUILDING_COSTS.road)) return state
  }
  
  // Count existing roads
  const roadCount = Object.values(state.edges)
    .filter(e => e.road.playerId === playerId)
    .length
  if (roadCount >= PIECE_LIMITS.roads) return state
  
  // Place road
  const newEdges = { ...state.edges }
  newEdges[edgeId] = {
    ...state.edges[edgeId],
    road: { playerId, color: player.color }
  }
  
  // Deduct resources (not during setup)
  let newPlayers = state.players
  if (!state.isSetupPhase) {
    newPlayers = state.players.map(p => {
      if (p.id === playerId) {
        return {
          ...p,
          resources: subtractResources(p.resources, BUILDING_COSTS.road)
        }
      }
      return p
    })
  }
  
  // Recalculate longest road
  const newState = { ...state, edges: newEdges, players: newPlayers }
  return updateLongestRoad(newState)
}

// Buy development card
export function buyDevCard(state: GameState, playerId: string): GameState {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return state
  
  if (!hasResources(player.resources, BUILDING_COSTS.devCard)) return state
  if (state.devCardDeck.length === 0) return state
  
  const [card, ...remainingDeck] = state.devCardDeck
  
  const newPlayers = state.players.map(p => {
    if (p.id === playerId) {
      const vpIncrease = card.type === 'victory_point' ? 1 : 0
      return {
        ...p,
        resources: subtractResources(p.resources, BUILDING_COSTS.devCard),
        devCards: [...p.devCards, card],
        victoryPoints: p.victoryPoints + vpIncrease
      }
    }
    return p
  })
  
  return { ...state, players: newPlayers, devCardDeck: remainingDeck }
}

// Play knight card
export function playKnight(
  state: GameState,
  playerId: string,
  hexId: number,
  stealFromPlayerId?: string
): GameState {
  const player = state.players.find(p => p.id === playerId)
  if (!player) return state
  
  const knightIndex = player.devCards.findIndex(c => c.type === 'knight')
  if (knightIndex === -1) return state
  
  // Remove card and increment knights played
  const newDevCards = [...player.devCards]
  newDevCards.splice(knightIndex, 1)
  
  let newState = {
    ...state,
    players: state.players.map(p => {
      if (p.id === playerId) {
        return { ...p, devCards: newDevCards, knightsPlayed: p.knightsPlayed + 1 }
      }
      return p
    })
  }
  
  // Move robber
  newState = moveRobber(newState, hexId, stealFromPlayerId)
  
  // Check for largest army
  return updateLargestArmy(newState)
}

// Maritime trade (4:1, 3:1 harbor, or 2:1 harbor)
export function maritimeTrade(
  state: GameState,
  playerId: string,
  giveResource: keyof Resources,
  getResource: keyof Resources
): GameState {
  const playerIndex = state.players.findIndex(p => p.id === playerId)
  if (playerIndex === -1) return state
  
  const player = state.players[playerIndex]
  
  // Determine trade ratio
  let ratio = 4 // Default 4:1
  
  // Check for harbors
  state.harbors.forEach(harbor => {
    // Check if player has settlement/city at harbor vertices
    const hasAccess = harbor.vertices.some(vId => 
      state.vertices[vId]?.building.playerId === playerId
    )
    
    if (hasAccess) {
      if (harbor.type === '3:1') {
        ratio = Math.min(ratio, 3)
      } else if (harbor.resource === giveResource) {
        ratio = Math.min(ratio, 2)
      }
    }
  })
  
  if (player.resources[giveResource] < ratio) return state
  
  const newPlayers = [...state.players]
  newPlayers[playerIndex] = {
    ...player,
    resources: {
      ...player.resources,
      [giveResource]: player.resources[giveResource] - ratio,
      [getResource]: player.resources[getResource] + 1
    }
  }
  
  return { ...state, players: newPlayers }
}

// End turn
export function endTurn(state: GameState): GameState {
  let nextPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length
  let newSetupRound = state.setupRound
  let isSetupPhase = state.isSetupPhase
  
  // Handle setup phase progression
  if (state.isSetupPhase) {
    if (state.setupRound === 1) {
      if (nextPlayerIndex === 0) {
        // All players placed, start round 2 (reverse order)
        newSetupRound = 2
        nextPlayerIndex = state.players.length - 1
      }
    } else {
      // Round 2 goes in reverse
      nextPlayerIndex = state.currentPlayerIndex - 1
      if (nextPlayerIndex < 0) {
        // Setup complete!
        isSetupPhase = false
        nextPlayerIndex = 0
      }
    }
  }
  
  return {
    ...state,
    currentPlayerIndex: nextPlayerIndex,
    turnPhase: isSetupPhase ? 'main' : 'roll',
    isSetupPhase,
    setupRound: newSetupRound,
    turnNumber: state.turnNumber + 1
  }
}

// Helper functions
function hasResources(have: Resources, need: Partial<Resources>): boolean {
  for (const [resource, amount] of Object.entries(need)) {
    if ((amount || 0) > have[resource as keyof Resources]) return false
  }
  return true
}

function subtractResources(have: Resources, cost: Partial<Resources>): Resources {
  const result = { ...have }
  for (const [resource, amount] of Object.entries(cost)) {
    result[resource as keyof Resources] -= amount || 0
  }
  return result
}

function addResources(have: Resources, gain: Partial<Resources>): Resources {
  const result = { ...have }
  for (const [resource, amount] of Object.entries(gain)) {
    result[resource as keyof Resources] += amount || 0
  }
  return result
}

function updateLongestRoad(state: GameState): GameState {
  let longestLength = 4 // Minimum to get the card
  let holder = state.longestRoadHolder
  
  state.players.forEach(player => {
    const roadLength = calculateLongestRoad(player.id, state.edges, state.vertices)
    if (roadLength > longestLength) {
      longestLength = roadLength
      holder = player.id
    } else if (roadLength === longestLength && holder !== player.id) {
      // Ties don't change holder
    }
  })
  
  // Update victory points
  const newPlayers = state.players.map(p => {
    let vp = p.victoryPoints
    // Remove old bonus
    if (state.longestRoadHolder === p.id && holder !== p.id) {
      vp -= 2
    }
    // Add new bonus
    if (holder === p.id && state.longestRoadHolder !== p.id) {
      vp += 2
    }
    return {
      ...p,
      longestRoadLength: calculateLongestRoad(p.id, state.edges, state.vertices),
      victoryPoints: vp
    }
  })
  
  return { ...state, players: newPlayers, longestRoadHolder: holder }
}

function updateLargestArmy(state: GameState): GameState {
  let mostKnights = 2 // Minimum to get the card
  let holder = state.largestArmyHolder
  
  state.players.forEach(player => {
    if (player.knightsPlayed > mostKnights) {
      mostKnights = player.knightsPlayed
      holder = player.id
    }
  })
  
  // Update victory points
  const newPlayers = state.players.map(p => {
    let vp = p.victoryPoints
    // Remove old bonus
    if (state.largestArmyHolder === p.id && holder !== p.id) {
      vp -= 2
    }
    // Add new bonus
    if (holder === p.id && state.largestArmyHolder !== p.id) {
      vp += 2
    }
    return { ...p, victoryPoints: vp }
  })
  
  return { ...state, players: newPlayers, largestArmyHolder: holder }
}

