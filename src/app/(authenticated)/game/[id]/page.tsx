'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import CatanBoard from '@/components/game/CatanBoard'
import { 
  GameState, 
  PlayerColor, 
  Resources,
  BUILDING_COSTS,
  TERRAIN_RESOURCES,
  NUMBER_PROBABILITIES
} from '@/lib/game/types'
import { 
  initializeGame, 
  rollDice, 
  buildSettlement, 
  buildCity, 
  buildRoad,
  moveRobber,
  maritimeTrade,
  buyDevCard,
  endTurn,
  discardCards,
} from '@/lib/game/state'
import { generateBoard, isValidSettlementPlacement, isValidRoadPlacement } from '@/lib/game/board'

// Player colors
const PLAYER_COLORS: PlayerColor[] = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'CYAN', 'ORANGE', 'PINK']

const COLOR_CLASSES: Record<PlayerColor, string> = {
  RED: 'bg-player-red',
  BLUE: 'bg-player-blue',
  GREEN: 'bg-player-green',
  YELLOW: 'bg-player-yellow',
  PURPLE: 'bg-player-purple',
  CYAN: 'bg-player-cyan',
  ORANGE: 'bg-player-orange',
  PINK: 'bg-player-pink',
}

const RESOURCE_ICONS: Record<keyof Resources, string> = {
  lumber: '🌲',
  brick: '🧱',
  wool: '🐑',
  grain: '🌾',
  ore: '⛰️',
}

export default function GamePage() {
  const params = useParams()
  const router = useRouter()
  const { user, profile } = useAuth()
  const gameId = params.id as string
  
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // UI state
  const [buildMode, setBuildMode] = useState<'settlement' | 'city' | 'road' | null>(null)
  const [showDice, setShowDice] = useState(false)
  const [isRolling, setIsRolling] = useState(false)
  const [setupPlacement, setSetupPlacement] = useState<{
    settlementPlaced: boolean
    roadPlaced: boolean
    lastSettlement?: string
  }>({ settlementPlaced: false, roadPlaced: false })
  const [showTradeModal, setShowTradeModal] = useState(false)
  const [selectedTradeResource, setSelectedTradeResource] = useState<keyof Resources | null>(null)
  const [chatMessages, setChatMessages] = useState<any[]>([
    { id: '1', userId: 'system', username: 'System', message: 'Game started! Good luck!', timestamp: new Date().toISOString(), type: 'system' },
  ])
  const [chatInput, setChatInput] = useState('')
  
  // Initialize game
  useEffect(() => {
    // For now, initialize a mock game with 4 players
    // In production, this would fetch from the API
    const mockPlayers = [
      { id: user?.id || '1', username: profile?.username || 'You', avatarUrl: null, color: 'RED' as PlayerColor },
      { id: '2', username: 'Alice', avatarUrl: null, color: 'BLUE' as PlayerColor },
      { id: '3', username: 'Bob', avatarUrl: null, color: 'GREEN' as PlayerColor },
      { id: '4', username: 'Charlie', avatarUrl: null, color: 'YELLOW' as PlayerColor },
    ]
    
    const initialState = initializeGame(mockPlayers)
    setGameState(initialState)
    setLoading(false)
  }, [user, profile])
  
  // Get current player
  const currentPlayer = gameState?.players[gameState.currentPlayerIndex]
  const isMyTurn = currentPlayer?.id === user?.id
  const myPlayer = gameState?.players.find(p => p.id === user?.id)
  
  // Calculate valid placements
  const validVertices = gameState ? Object.keys(gameState.vertices).filter(vId => {
    if (buildMode === 'settlement') {
      return isValidSettlementPlacement(vId, gameState.vertices, gameState.edges, currentPlayer?.id || '', gameState.isSetupPhase)
    }
    if (buildMode === 'city') {
      const v = gameState.vertices[vId]
      return v.building.type === 'settlement' && v.building.playerId === currentPlayer?.id
    }
    return false
  }) : []
  
  const validEdges = gameState ? Object.keys(gameState.edges).filter(eId => {
    if (buildMode === 'road') {
      return isValidRoadPlacement(
        eId, 
        gameState.edges, 
        gameState.vertices, 
        currentPlayer?.id || '', 
        gameState.isSetupPhase,
        setupPlacement.lastSettlement
      )
    }
    return false
  }) : []
  
  // Handle dice roll
  const handleRollDice = () => {
    if (!gameState || !isMyTurn) return
    
    setIsRolling(true)
    setShowDice(true)
    
    setTimeout(() => {
      const newState = rollDice(gameState)
      setGameState(newState)
      setIsRolling(false)
      
      // Add chat message
      if (newState.lastDiceRoll) {
        const total = newState.lastDiceRoll[0] + newState.lastDiceRoll[1]
        setChatMessages(prev => [...prev, {
          id: Date.now().toString(),
          userId: 'system',
          username: 'System',
          message: `${currentPlayer?.username} rolled ${total} (${newState.lastDiceRoll![0]} + ${newState.lastDiceRoll![1]})${total === 7 ? ' - Robber activated!' : ''}`,
          timestamp: new Date().toISOString(),
          type: 'system',
        }])
      }
    }, 1200)
  }
  
  // Handle building
  const handleVertexClick = (vertexId: string) => {
    if (!gameState || !isMyTurn) return
    
    if (buildMode === 'settlement') {
      const newState = buildSettlement(gameState, vertexId, currentPlayer!.id)
      if (newState !== gameState) {
        setGameState(newState)
        setChatMessages(prev => [...prev, {
          id: Date.now().toString(),
          userId: 'system',
          username: 'System',
          message: `${currentPlayer?.username} built a settlement`,
          timestamp: new Date().toISOString(),
          type: 'system',
        }])
        
        if (gameState.isSetupPhase) {
          setSetupPlacement({ settlementPlaced: true, roadPlaced: false, lastSettlement: vertexId })
          setBuildMode('road')
        } else {
          setBuildMode(null)
        }
      }
    } else if (buildMode === 'city') {
      const newState = buildCity(gameState, vertexId, currentPlayer!.id)
      if (newState !== gameState) {
        setGameState(newState)
        setChatMessages(prev => [...prev, {
          id: Date.now().toString(),
          userId: 'system',
          username: 'System',
          message: `${currentPlayer?.username} built a city`,
          timestamp: new Date().toISOString(),
          type: 'system',
        }])
        setBuildMode(null)
      }
    }
  }
  
  const handleEdgeClick = (edgeId: string) => {
    if (!gameState || !isMyTurn || buildMode !== 'road') return
    
    const newState = buildRoad(gameState, edgeId, currentPlayer!.id, setupPlacement.lastSettlement)
    if (newState !== gameState) {
      setGameState(newState)
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        userId: 'system',
        username: 'System',
        message: `${currentPlayer?.username} built a road`,
        timestamp: new Date().toISOString(),
        type: 'system',
      }])
      
      if (gameState.isSetupPhase) {
        setSetupPlacement({ settlementPlaced: false, roadPlaced: true })
      }
      setBuildMode(null)
    }
  }
  
  // Handle robber placement
  const handleHexClick = (hexId: number) => {
    if (!gameState || !isMyTurn || gameState.turnPhase !== 'robber') return
    
    // Find players with buildings adjacent to this hex
    const adjacentPlayers = new Set<string>()
    Object.values(gameState.vertices).forEach(v => {
      if (v.hexes.includes(hexId) && v.building.playerId && v.building.playerId !== currentPlayer?.id) {
        adjacentPlayers.add(v.building.playerId)
      }
    })
    
    // For now, steal from first adjacent player (in full game, would show selection)
    const stealFrom = Array.from(adjacentPlayers)[0]
    const newState = moveRobber(gameState, hexId, stealFrom)
    
    if (newState !== gameState) {
      setGameState(newState)
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        userId: 'system',
        username: 'System',
        message: `${currentPlayer?.username} moved the robber${stealFrom ? ' and stole a card' : ''}`,
        timestamp: new Date().toISOString(),
        type: 'system',
      }])
    }
  }
  
  // Handle end turn
  const handleEndTurn = () => {
    if (!gameState || !isMyTurn) return
    
    // During setup, must place settlement and road
    if (gameState.isSetupPhase && (!setupPlacement.settlementPlaced || buildMode === 'road')) {
      return
    }
    
    const newState = endTurn(gameState)
    setGameState(newState)
    setSetupPlacement({ settlementPlaced: false, roadPlaced: false })
    setBuildMode(null)
    
    setChatMessages(prev => [...prev, {
      id: Date.now().toString(),
      userId: 'system',
      username: 'System',
      message: `${currentPlayer?.username} ended their turn`,
      timestamp: new Date().toISOString(),
      type: 'system',
    }])
  }
  
  // Handle maritime trade
  const handleTrade = (give: keyof Resources, get: keyof Resources) => {
    if (!gameState || !isMyTurn) return
    
    const newState = maritimeTrade(gameState, currentPlayer!.id, give, get)
    if (newState !== gameState) {
      setGameState(newState)
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        userId: 'system',
        username: 'System',
        message: `${currentPlayer?.username} traded for ${RESOURCE_ICONS[get]}`,
        timestamp: new Date().toISOString(),
        type: 'system',
      }])
    }
    setShowTradeModal(false)
    setSelectedTradeResource(null)
  }
  
  // Handle buy dev card
  const handleBuyDevCard = () => {
    if (!gameState || !isMyTurn) return
    
    const newState = buyDevCard(gameState, currentPlayer!.id)
    if (newState !== gameState) {
      setGameState(newState)
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        userId: 'system',
        username: 'System',
        message: `${currentPlayer?.username} bought a development card`,
        timestamp: new Date().toISOString(),
        type: 'system',
      }])
    }
  }
  
  // Handle chat
  const handleSendChat = () => {
    if (!chatInput.trim()) return
    
    setChatMessages(prev => [...prev, {
      id: Date.now().toString(),
      userId: user?.id,
      username: profile?.username || 'You',
      message: chatInput,
      timestamp: new Date().toISOString(),
      type: 'chat',
      color: myPlayer?.color,
    }])
    setChatInput('')
  }
  
  // Can afford checks
  const canAfford = (cost: Partial<Resources>) => {
    if (!myPlayer) return false
    return Object.entries(cost).every(([r, amount]) => 
      myPlayer.resources[r as keyof Resources] >= (amount || 0)
    )
  }
  
  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="size-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  
  if (error || !gameState) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <p className="text-text-secondary">{error || 'Failed to load game'}</p>
        <button
          onClick={() => router.push('/lobby')}
          className="bg-primary hover:bg-primary-hover text-bg-app px-6 py-2 rounded-lg font-bold"
        >
          Back to Lobby
        </button>
      </div>
    )
  }
  
  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-bg-app">
      {/* Top bar */}
      <div className="h-12 bg-bg-secondary/80 backdrop-blur-sm border-b border-border-subtle flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push('/lobby')}
            className="flex items-center gap-2 text-text-secondary hover:text-text-primary"
          >
            ← Leave Game
          </button>
          <div className="h-6 w-px bg-border" />
          <span className="font-mono font-bold text-primary">Room: {gameId.slice(0, 6).toUpperCase()}</span>
        </div>
        
        <div className="flex items-center gap-4">
          {gameState.isSetupPhase && (
            <span className="px-3 py-1 bg-warning/20 text-warning rounded-lg text-sm font-bold">
              Setup Phase - Round {gameState.setupRound}
            </span>
          )}
          <span className="text-sm text-text-muted">
            Turn {gameState.turnNumber} • {currentPlayer?.username}'s turn
          </span>
        </div>
      </div>
      
      {/* Main game area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar - Players */}
        <div className="w-56 shrink-0 p-3 overflow-y-auto border-r border-border-subtle bg-bg-secondary/30">
          <h3 className="text-sm font-bold text-text-muted mb-3">PLAYERS</h3>
          {gameState.players.map((player, idx) => (
            <div 
              key={player.id}
              className={`p-3 rounded-lg mb-2 ${
                idx === gameState.currentPlayerIndex 
                  ? 'bg-bg-card ring-2 ring-primary' 
                  : 'bg-bg-card/50'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-4 h-4 rounded-full ${COLOR_CLASSES[player.color]}`} />
                <span className="font-bold text-sm flex-1">{player.username}</span>
                <span className="text-lg font-bold text-gold">{player.victoryPoints}</span>
              </div>
              
              <div className="flex items-center gap-1 text-xs text-text-muted">
                <span>🃏 {player.devCards.length}</span>
                <span className="mx-1">•</span>
                <span>⚔️ {player.knightsPlayed}</span>
                <span className="mx-1">•</span>
                <span>🛣️ {player.longestRoadLength}</span>
              </div>
              
              {/* Show badges */}
              <div className="flex gap-1 mt-2">
                {gameState.longestRoadHolder === player.id && (
                  <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">Longest Road</span>
                )}
                {gameState.largestArmyHolder === player.id && (
                  <span className="text-xs bg-warning/20 text-warning px-2 py-0.5 rounded">Largest Army</span>
                )}
              </div>
            </div>
          ))}
        </div>
        
        {/* Center - Game board */}
        <div className="flex-1 flex flex-col items-center justify-center overflow-hidden p-4 bg-gradient-radial from-bg-secondary to-bg-app">
          <CatanBoard
            hexes={gameState.hexes}
            vertices={gameState.vertices}
            edges={gameState.edges}
            harbors={gameState.harbors}
            robberPosition={gameState.robberPosition}
            onHexClick={handleHexClick}
            onVertexClick={handleVertexClick}
            onEdgeClick={handleEdgeClick}
            highlightVertices={validVertices}
            highlightEdges={validEdges}
            buildMode={buildMode}
            currentPlayerId={currentPlayer?.id}
          />
          
          {/* Dice display */}
          {showDice && gameState.lastDiceRoll && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 
                          bg-bg-card/95 backdrop-blur-sm rounded-2xl p-6 shadow-2xl animate-slide-up">
              <div className="flex gap-4 mb-4">
                <div className={`w-16 h-16 bg-white rounded-xl flex items-center justify-center text-3xl font-bold text-bg-app
                              ${isRolling ? 'animate-bounce' : ''}`}>
                  {gameState.lastDiceRoll[0]}
                </div>
                <div className={`w-16 h-16 bg-white rounded-xl flex items-center justify-center text-3xl font-bold text-bg-app
                              ${isRolling ? 'animate-bounce' : ''}`}>
                  {gameState.lastDiceRoll[1]}
                </div>
              </div>
              <div className="text-center">
                <span className="text-2xl font-bold">
                  {gameState.lastDiceRoll[0] + gameState.lastDiceRoll[1]}
                </span>
              </div>
              {!isRolling && (
                <button 
                  onClick={() => setShowDice(false)}
                  className="mt-4 w-full py-2 bg-primary hover:bg-primary-hover text-bg-app rounded-lg font-bold"
                >
                  OK
                </button>
              )}
            </div>
          )}
        </div>
        
        {/* Right sidebar - Chat */}
        <div className="w-64 shrink-0 p-3 overflow-hidden border-l border-border-subtle bg-bg-secondary/30 flex flex-col">
          <h3 className="text-sm font-bold text-text-muted mb-3">GAME LOG</h3>
          
          <div className="flex-1 overflow-y-auto space-y-2 mb-3">
            {chatMessages.map(msg => (
              <div key={msg.id} className={`text-xs ${msg.type === 'system' ? 'text-text-muted italic' : ''}`}>
                {msg.type !== 'system' && (
                  <span className="font-bold" style={{ color: msg.color ? `var(--color-player-${msg.color.toLowerCase()})` : undefined }}>
                    {msg.username}:
                  </span>
                )}
                <span className="ml-1">{msg.message}</span>
              </div>
            ))}
          </div>
          
          <div className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSendChat()}
              placeholder="Type a message..."
              className="flex-1 bg-bg-card border border-border rounded-lg px-3 py-2 text-sm"
            />
            <button 
              onClick={handleSendChat}
              className="bg-primary hover:bg-primary-hover text-bg-app px-3 py-2 rounded-lg font-bold"
            >
              →
            </button>
          </div>
        </div>
      </div>
      
      {/* Bottom panel - Resources & Actions */}
      <div className="border-t border-border-subtle bg-bg-secondary/80 backdrop-blur-sm p-3">
        <div className="max-w-6xl mx-auto flex items-center gap-4">
          {/* My Resources */}
          <div className="flex items-center gap-2">
            {myPlayer && Object.entries(myPlayer.resources).map(([resource, count]) => (
              <div key={resource} className="flex items-center gap-1 bg-bg-card px-3 py-2 rounded-lg min-w-[70px]">
                <span className="text-lg">{RESOURCE_ICONS[resource as keyof Resources]}</span>
                <span className="font-bold">{count}</span>
              </div>
            ))}
          </div>
          
          <div className="flex-1" />
          
          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Setup phase instructions */}
            {gameState.isSetupPhase && isMyTurn && (
              <span className="text-sm text-warning mr-4">
                {!setupPlacement.settlementPlaced 
                  ? '📍 Place a settlement' 
                  : buildMode === 'road' 
                    ? '🛣️ Place a road next to your settlement'
                    : '✓ Click End Turn'}
              </span>
            )}
            
            {/* Roll dice */}
            {!gameState.isSetupPhase && gameState.turnPhase === 'roll' && isMyTurn && (
              <button
                onClick={handleRollDice}
                className="bg-primary hover:bg-primary-hover text-bg-app px-6 py-2 rounded-lg font-bold flex items-center gap-2"
              >
                🎲 Roll Dice
              </button>
            )}
            
            {/* Move robber instruction */}
            {gameState.turnPhase === 'robber' && isMyTurn && (
              <span className="text-sm text-warning mr-4">
                🥷 Click a hex to move the robber
              </span>
            )}
            
            {/* Build buttons */}
            {(gameState.turnPhase === 'main' || gameState.isSetupPhase) && isMyTurn && (
              <>
                {!gameState.isSetupPhase && (
                  <button
                    onClick={() => setShowTradeModal(true)}
                    className="bg-bg-card hover:bg-bg-hover text-text-primary px-4 py-2 rounded-lg font-bold"
                  >
                    🔄 Trade
                  </button>
                )}
                
                <button
                  onClick={() => setBuildMode(buildMode === 'road' ? null : 'road')}
                  disabled={!gameState.isSetupPhase && !canAfford(BUILDING_COSTS.road)}
                  className={`px-4 py-2 rounded-lg font-bold ${
                    buildMode === 'road' 
                      ? 'bg-primary text-bg-app' 
                      : 'bg-bg-card hover:bg-bg-hover text-text-primary disabled:opacity-50'
                  }`}
                >
                  🛣️ Road
                </button>
                
                <button
                  onClick={() => setBuildMode(buildMode === 'settlement' ? null : 'settlement')}
                  disabled={!gameState.isSetupPhase && !canAfford(BUILDING_COSTS.settlement)}
                  className={`px-4 py-2 rounded-lg font-bold ${
                    buildMode === 'settlement' 
                      ? 'bg-primary text-bg-app' 
                      : 'bg-bg-card hover:bg-bg-hover text-text-primary disabled:opacity-50'
                  }`}
                >
                  🏠 Settlement
                </button>
                
                {!gameState.isSetupPhase && (
                  <>
                    <button
                      onClick={() => setBuildMode(buildMode === 'city' ? null : 'city')}
                      disabled={!canAfford(BUILDING_COSTS.city)}
                      className={`px-4 py-2 rounded-lg font-bold ${
                        buildMode === 'city' 
                          ? 'bg-primary text-bg-app' 
                          : 'bg-bg-card hover:bg-bg-hover text-text-primary disabled:opacity-50'
                      }`}
                    >
                      🏰 City
                    </button>
                    
                    <button
                      onClick={handleBuyDevCard}
                      disabled={!canAfford(BUILDING_COSTS.devCard) || gameState.devCardDeck.length === 0}
                      className="bg-bg-card hover:bg-bg-hover text-text-primary px-4 py-2 rounded-lg font-bold disabled:opacity-50"
                    >
                      🃏 Dev Card
                    </button>
                  </>
                )}
              </>
            )}
            
            {/* End turn */}
            {isMyTurn && (gameState.turnPhase === 'main' || (gameState.isSetupPhase && setupPlacement.settlementPlaced && !buildMode)) && (
              <button
                onClick={handleEndTurn}
                className="bg-success hover:brightness-110 text-bg-app px-6 py-2 rounded-lg font-bold"
              >
                End Turn ✓
              </button>
            )}
            
            {/* Not my turn */}
            {!isMyTurn && (
              <span className="text-text-muted italic">
                Waiting for {currentPlayer?.username}...
              </span>
            )}
          </div>
        </div>
      </div>
      
      {/* Trade Modal */}
      {showTradeModal && myPlayer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-bg-card rounded-2xl p-6 w-96 animate-slide-up">
            <h2 className="text-xl font-bold mb-4">Maritime Trade</h2>
            
            {!selectedTradeResource ? (
              <>
                <p className="text-text-muted text-sm mb-4">Select a resource to trade:</p>
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {Object.entries(myPlayer.resources).map(([resource, count]) => {
                    // Determine trade ratio for this resource
                    let ratio = 4
                    gameState.harbors.forEach(h => {
                      const hasAccess = h.vertices.some(vId => 
                        gameState.vertices[vId]?.building.playerId === myPlayer.id
                      )
                      if (hasAccess) {
                        if (h.type === '3:1') ratio = Math.min(ratio, 3)
                        else if (h.resource === resource) ratio = Math.min(ratio, 2)
                      }
                    })
                    
                    return (
                      <button
                        key={resource}
                        onClick={() => count >= ratio && setSelectedTradeResource(resource as keyof Resources)}
                        disabled={count < ratio}
                        className="flex flex-col items-center gap-1 p-3 rounded-lg bg-bg-secondary hover:bg-bg-hover disabled:opacity-50"
                      >
                        <span className="text-2xl">{RESOURCE_ICONS[resource as keyof Resources]}</span>
                        <span className="text-xs">{count}</span>
                        <span className="text-xs text-text-muted">{ratio}:1</span>
                      </button>
                    )
                  })}
                </div>
              </>
            ) : (
              <>
                <p className="text-text-muted text-sm mb-4">
                  Trade {RESOURCE_ICONS[selectedTradeResource]} for:
                </p>
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {Object.keys(myPlayer.resources).filter(r => r !== selectedTradeResource).map(resource => (
                    <button
                      key={resource}
                      onClick={() => handleTrade(selectedTradeResource, resource as keyof Resources)}
                      className="flex flex-col items-center gap-1 p-3 rounded-lg bg-bg-secondary hover:bg-bg-hover"
                    >
                      <span className="text-2xl">{RESOURCE_ICONS[resource as keyof Resources]}</span>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setSelectedTradeResource(null)}
                  className="text-sm text-text-muted hover:text-text-primary"
                >
                  ← Back
                </button>
              </>
            )}
            
            <button
              onClick={() => { setShowTradeModal(false); setSelectedTradeResource(null) }}
              className="mt-4 w-full py-2 bg-bg-secondary hover:bg-bg-hover rounded-lg"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
