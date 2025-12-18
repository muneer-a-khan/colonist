'use client'

import { useState, useEffect, useCallback } from 'react'
import CatanBoard from '@/components/game/CatanBoard'
import { 
  GameState, 
  PlayerColor, 
  Resources,
  BUILDING_COSTS,
} from '@/lib/game/types'
import { 
  initializeGame, 
  rollDice, 
  buildSettlement, 
  buildCity, 
  buildRoad,
  moveRobber,
  endTurn,
} from '@/lib/game/state'
import { isValidSettlementPlacement, isValidRoadPlacement } from '@/lib/game/board'

// Player colors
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

const COLOR_BORDER: Record<PlayerColor, string> = {
  RED: 'border-player-red',
  BLUE: 'border-player-blue',
  GREEN: 'border-player-green',
  YELLOW: 'border-player-yellow',
  PURPLE: 'border-player-purple',
  CYAN: 'border-player-cyan',
  ORANGE: 'border-player-orange',
  PINK: 'border-player-pink',
}

const RESOURCE_ICONS: Record<keyof Resources, string> = {
  lumber: '🌲',
  brick: '🧱',
  wool: '🐑',
  grain: '🌾',
  ore: '⛰️',
}

const RESOURCE_COLORS: Record<keyof Resources, string> = {
  lumber: 'bg-green-600',
  brick: 'bg-orange-600',
  wool: 'bg-green-400',
  grain: 'bg-yellow-500',
  ore: 'bg-gray-500',
}

export default function GameTestPage() {
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [buildMode, setBuildMode] = useState<'settlement' | 'city' | 'road' | null>(null)
  const [showDice, setShowDice] = useState(false)
  const [isRolling, setIsRolling] = useState(false)
  const [showTrade, setShowTrade] = useState(false)
  const [turnTimer, setTurnTimer] = useState(120) // 2 minutes per turn
  const [setupPlacement, setSetupPlacement] = useState<{
    settlementPlaced: boolean
    lastSettlement?: string
  }>({ settlementPlaced: false })
  
  // Initialize game on mount
  useEffect(() => {
    const players = [
      { id: '1', username: 'You', avatarUrl: null, color: 'RED' as PlayerColor },
      { id: '2', username: 'Behre', avatarUrl: null, color: 'BLUE' as PlayerColor },
      { id: '3', username: 'Linn', avatarUrl: null, color: 'GREEN' as PlayerColor },
      { id: '4', username: 'Adam5654', avatarUrl: null, color: 'YELLOW' as PlayerColor },
    ]
    setGameState(initializeGame(players))
  }, [])

  // Turn timer countdown
  useEffect(() => {
    if (!gameState) return
    const interval = setInterval(() => {
      setTurnTimer(prev => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(interval)
  }, [gameState?.currentPlayerIndex])

  // Reset timer on turn change
  useEffect(() => {
    setTurnTimer(120)
  }, [gameState?.currentPlayerIndex])
  
  if (!gameState) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }
  
  const currentPlayer = gameState.players[gameState.currentPlayerIndex]
  const isMyTurn = currentPlayer.id === '1'
  const myPlayer = gameState.players.find(p => p.id === '1')!
  
  // Calculate valid placements
  const validVertices = Object.keys(gameState.vertices).filter(vId => {
    if (buildMode === 'settlement') {
      return isValidSettlementPlacement(vId, gameState.vertices, gameState.edges, currentPlayer.id, gameState.isSetupPhase)
    }
    if (buildMode === 'city') {
      const v = gameState.vertices[vId]
      return v.building.type === 'settlement' && v.building.playerId === currentPlayer.id
    }
    return false
  })
  
  const validEdges = Object.keys(gameState.edges).filter(eId => {
    if (buildMode === 'road') {
      return isValidRoadPlacement(
        eId, 
        gameState.edges, 
        gameState.vertices, 
        currentPlayer.id, 
        gameState.isSetupPhase,
        setupPlacement.lastSettlement
      )
    }
    return false
  })
  
  // Handlers
  const handleRollDice = () => {
    setIsRolling(true)
    setShowDice(true)
    setTimeout(() => {
      setGameState(rollDice(gameState))
      setIsRolling(false)
    }, 1200)
  }
  
  const handleVertexClick = (vertexId: string) => {
    if (!isMyTurn) return
    
    if (buildMode === 'settlement') {
      const newState = buildSettlement(gameState, vertexId, currentPlayer.id)
      if (newState !== gameState) {
        setGameState(newState)
        if (gameState.isSetupPhase) {
          setSetupPlacement({ settlementPlaced: true, lastSettlement: vertexId })
          setBuildMode('road')
        } else {
          setBuildMode(null)
        }
      }
    } else if (buildMode === 'city') {
      const newState = buildCity(gameState, vertexId, currentPlayer.id)
      if (newState !== gameState) {
        setGameState(newState)
        setBuildMode(null)
      }
    }
  }
  
  const handleEdgeClick = (edgeId: string) => {
    if (!isMyTurn || buildMode !== 'road') return
    
    const newState = buildRoad(gameState, edgeId, currentPlayer.id, setupPlacement.lastSettlement)
    if (newState !== gameState) {
      setGameState(newState)
      if (gameState.isSetupPhase) {
        setSetupPlacement({ settlementPlaced: false })
      }
      setBuildMode(null)
    }
  }
  
  const handleHexClick = (hexId: number) => {
    if (!isMyTurn || gameState.turnPhase !== 'robber') return
    
    const adjacentPlayers = new Set<string>()
    Object.values(gameState.vertices).forEach(v => {
      if (v.hexes.includes(hexId) && v.building.playerId && v.building.playerId !== currentPlayer.id) {
        adjacentPlayers.add(v.building.playerId)
      }
    })
    
    const stealFrom = Array.from(adjacentPlayers)[0]
    const newState = moveRobber(gameState, hexId, stealFrom)
    if (newState !== gameState) {
      setGameState(newState)
    }
  }
  
  const handleEndTurn = () => {
    if (gameState.isSetupPhase && (!setupPlacement.settlementPlaced || buildMode === 'road')) return
    
    setGameState(endTurn(gameState))
    setSetupPlacement({ settlementPlaced: false })
    setBuildMode(null)
  }
  
  const canAfford = (cost: Partial<Resources>) => {
    return Object.entries(cost).every(([r, amount]) => 
      myPlayer.resources[r as keyof Resources] >= (amount || 0)
    )
  }

  const totalResources = (player: typeof myPlayer) => {
    return Object.values(player.resources).reduce((sum, count) => sum + count, 0)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Calculate bank totals (19 of each resource minus what players have)
  const bankTotals = {
    lumber: 19 - gameState.players.reduce((sum, p) => sum + p.resources.lumber, 0),
    brick: 19 - gameState.players.reduce((sum, p) => sum + p.resources.brick, 0),
    wool: 19 - gameState.players.reduce((sum, p) => sum + p.resources.wool, 0),
    grain: 19 - gameState.players.reduce((sum, p) => sum + p.resources.grain, 0),
    ore: 19 - gameState.players.reduce((sum, p) => sum + p.resources.ore, 0),
  }
  const totalBankCards = Object.values(bankTotals).reduce((sum, count) => sum + count, 0)
  
  return (
    <div className="min-h-screen bg-[#e8e4dc] text-gray-800 flex flex-col">
      {/* Top Resource Bar - Like Colonist.io */}
      <div className="h-16 bg-[#d4cfc4] border-b-2 border-[#b8b3a8] flex items-center justify-center px-4 shadow-md">
        <div className="flex items-center gap-1">
          {/* Bank icon */}
          <div className="flex items-center gap-2 bg-[#c4bfb4] px-3 py-2 rounded-l-lg border-2 border-[#a09a8f]">
            <span className="text-2xl">🏛️</span>
          </div>
          
          {/* Resource cards */}
          {Object.entries(bankTotals).map(([resource, count]) => (
            <div 
              key={resource}
              className={`${RESOURCE_COLORS[resource as keyof Resources]} px-4 py-2 flex flex-col items-center justify-center border-2 border-[#a09a8f] min-w-[60px]`}
            >
              <span className="text-xl">{RESOURCE_ICONS[resource as keyof Resources]}</span>
              <span className="text-white font-bold text-lg drop-shadow-md">{count}</span>
            </div>
          ))}
          
          {/* Total bank */}
          <div className="flex items-center gap-2 bg-gradient-to-b from-blue-400 to-blue-600 px-4 py-2 rounded-r-lg border-2 border-[#a09a8f] min-w-[60px]">
            <div className="flex flex-col items-center">
              <span className="text-xs text-white/80">Bank</span>
              <span className="text-white font-bold text-xl">{totalBankCards}</span>
            </div>
          </div>
        </div>

        {/* Turn Timer */}
        <div className="absolute right-4 flex items-center gap-2">
          <div className={`px-4 py-2 rounded-lg font-bold text-lg ${turnTimer < 30 ? 'bg-red-500 text-white animate-pulse' : 'bg-[#c4bfb4] text-gray-700'}`}>
            ⏱️ {formatTime(turnTimer)}
          </div>
        </div>
      </div>
      
      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Players sidebar - Colonist.io style */}
        <div className="w-80 p-3 bg-[#d4cfc4] border-r-2 border-[#b8b3a8] overflow-y-auto">
          {gameState.players.map((player, idx) => (
            <div 
              key={player.id}
              className={`bg-[#e8e4dc] rounded-lg mb-2 overflow-hidden border-2 ${
                idx === gameState.currentPlayerIndex 
                  ? `${COLOR_BORDER[player.color]} shadow-lg` 
                  : 'border-[#c4bfb4]'
              }`}
            >
              {/* Player header */}
              <div className={`px-3 py-2 ${idx === gameState.currentPlayerIndex ? 'bg-blue-100' : 'bg-[#d4cfc4]'} border-b border-[#c4bfb4]`}>
                <span className="font-bold text-gray-800">{player.username}</span>
              </div>
              
              {/* Player content */}
              <div className="p-3 flex items-start gap-3">
                {/* Avatar with VP */}
                <div className="relative">
                  <div className={`w-14 h-14 rounded-full ${COLOR_CLASSES[player.color]} flex items-center justify-center border-4 border-white shadow-md`}>
                    <span className="text-2xl">👤</span>
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-white rounded-full w-6 h-6 flex items-center justify-center border-2 border-gray-300 text-xs font-bold">
                    {player.victoryPoints}
                  </div>
                </div>
                
                {/* Cards info */}
                <div className="flex gap-2 flex-wrap">
                  {/* Resource cards (blue with ?) */}
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-14 bg-gradient-to-b from-blue-400 to-blue-600 rounded-md flex items-center justify-center border-2 border-blue-700 shadow-md">
                      <span className="text-white font-bold text-xl">?</span>
                    </div>
                    <span className="text-xs font-bold mt-1 text-green-600">{totalResources(player)}</span>
                  </div>
                  
                  {/* Dev cards (purple with ?) */}
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-14 bg-gradient-to-b from-purple-400 to-purple-600 rounded-md flex items-center justify-center border-2 border-purple-700 shadow-md">
                      <span className="text-white font-bold text-xl">?</span>
                    </div>
                    <span className="text-xs font-bold mt-1">{player.developmentCards?.length || 0}</span>
                  </div>
                  
                  {/* Roads */}
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-14 bg-[#d4cfc4] rounded-md flex items-center justify-center border-2 border-[#b8b3a8]">
                      <span className="text-2xl">🛤️</span>
                    </div>
                    <span className="text-xs font-bold mt-1">{player.roadsBuilt || 0}</span>
                  </div>
                  
                  {/* Settlements */}
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-14 bg-[#d4cfc4] rounded-md flex items-center justify-center border-2 border-[#b8b3a8]">
                      <span className="text-2xl">🏠</span>
                    </div>
                    <span className="text-xs font-bold mt-1">{player.settlementsBuilt || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {/* Special cards */}
          <div className="mt-4 space-y-2">
            {gameState.longestRoadHolder && (
              <div className="p-3 bg-blue-100 rounded-lg text-sm font-medium border-2 border-blue-300">
                🛣️ Longest Road: {gameState.players.find(p => p.id === gameState.longestRoadHolder)?.username}
              </div>
            )}
            {gameState.largestArmyHolder && (
              <div className="p-3 bg-yellow-100 rounded-lg text-sm font-medium border-2 border-yellow-300">
                ⚔️ Largest Army: {gameState.players.find(p => p.id === gameState.largestArmyHolder)?.username}
              </div>
            )}
          </div>
        </div>
        
        {/* Game board */}
        <div className="flex-1 flex items-center justify-center p-4 overflow-hidden bg-[#4A90D9]">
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
            currentPlayerId={currentPlayer.id}
          />
          
          {/* Dice overlay */}
          {showDice && gameState.lastDiceRoll && (
            <div className="absolute bg-white/95 backdrop-blur rounded-2xl p-8 shadow-2xl border-4 border-gray-300">
              <div className="flex gap-6 mb-6">
                <div className={`w-20 h-20 bg-white rounded-xl flex items-center justify-center text-4xl font-bold text-gray-800 shadow-lg border-4 border-gray-200 ${isRolling ? 'animate-bounce' : ''}`}>
                  {gameState.lastDiceRoll[0]}
                </div>
                <div className={`w-20 h-20 bg-white rounded-xl flex items-center justify-center text-4xl font-bold text-gray-800 shadow-lg border-4 border-gray-200 ${isRolling ? 'animate-bounce' : ''}`}>
                  {gameState.lastDiceRoll[1]}
                </div>
              </div>
              <div className="text-center text-3xl font-bold mb-6 text-gray-800">
                = {gameState.lastDiceRoll[0] + gameState.lastDiceRoll[1]}
              </div>
              {!isRolling && (
                <button onClick={() => setShowDice(false)} className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-bold text-lg">
                  OK
                </button>
              )}
            </div>
          )}

          {/* Trade Modal */}
          {showTrade && (
            <div className="absolute bg-white/95 backdrop-blur rounded-2xl p-6 shadow-2xl w-80 border-4 border-gray-300">
              <h3 className="text-xl font-bold mb-4 text-gray-800">🔄 Trade</h3>
              <p className="text-gray-600 mb-4">Maritime trade with ports (4:1 or better with port)</p>
              <div className="space-y-2 mb-4">
                {Object.entries(myPlayer.resources).map(([r, count]) => (
                  <div key={r} className="flex items-center justify-between bg-gray-100 p-2 rounded-lg">
                    <span className="flex items-center gap-2">
                      <span className="text-xl">{RESOURCE_ICONS[r as keyof Resources]}</span>
                      <span className="capitalize">{r}</span>
                    </span>
                    <span className="font-bold">{count}</span>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => setShowTrade(false)} 
                className="w-full py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Bottom action bar */}
      <div className="h-20 bg-[#d4cfc4] border-t-2 border-[#b8b3a8] p-3">
        <div className="max-w-6xl mx-auto flex items-center gap-4 h-full">
          {/* My Resources */}
          <div className="flex gap-2">
            {Object.entries(myPlayer.resources).map(([r, count]) => (
              <div 
                key={r} 
                className={`${RESOURCE_COLORS[r as keyof Resources]} px-4 py-2 rounded-lg shadow-md flex flex-col items-center min-w-[50px] border-2 border-white/30`}
              >
                <span className="text-xl">{RESOURCE_ICONS[r as keyof Resources]}</span>
                <span className="font-bold text-white text-lg">{count}</span>
              </div>
            ))}
          </div>
          
          <div className="flex-1" />
          
          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {/* Roll Dice */}
            {!gameState.isSetupPhase && gameState.turnPhase === 'roll' && isMyTurn && (
              <button 
                onClick={handleRollDice} 
                className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-bold text-lg shadow-lg border-2 border-green-600"
              >
                🎲 Roll
              </button>
            )}
            
            {/* Trade Button */}
            {(gameState.turnPhase === 'main' || gameState.isSetupPhase) && isMyTurn && (
              <button
                onClick={() => setShowTrade(true)}
                className="px-5 py-3 rounded-xl font-bold text-lg bg-yellow-400 hover:bg-yellow-500 text-gray-800 shadow-lg border-2 border-yellow-500"
              >
                🔄 Trade
              </button>
            )}
            
            {/* Building buttons */}
            {(gameState.turnPhase === 'main' || gameState.isSetupPhase) && isMyTurn && (
              <>
                <button
                  onClick={() => setBuildMode(buildMode === 'road' ? null : 'road')}
                  disabled={!gameState.isSetupPhase && !canAfford(BUILDING_COSTS.road)}
                  className={`px-5 py-3 rounded-xl font-bold text-lg transition-all shadow-lg border-2 ${
                    buildMode === 'road' 
                      ? 'bg-blue-500 text-white border-blue-600' 
                      : 'bg-white hover:bg-gray-100 text-gray-800 border-gray-300'
                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  🛣️ Road
                </button>
                <button
                  onClick={() => setBuildMode(buildMode === 'settlement' ? null : 'settlement')}
                  disabled={!gameState.isSetupPhase && !canAfford(BUILDING_COSTS.settlement)}
                  className={`px-5 py-3 rounded-xl font-bold text-lg transition-all shadow-lg border-2 ${
                    buildMode === 'settlement' 
                      ? 'bg-blue-500 text-white border-blue-600' 
                      : 'bg-white hover:bg-gray-100 text-gray-800 border-gray-300'
                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  🏠 Settlement
                </button>
                <button
                  onClick={() => setBuildMode(buildMode === 'city' ? null : 'city')}
                  disabled={!canAfford(BUILDING_COSTS.city)}
                  className={`px-5 py-3 rounded-xl font-bold text-lg transition-all shadow-lg border-2 ${
                    buildMode === 'city' 
                      ? 'bg-blue-500 text-white border-blue-600' 
                      : 'bg-white hover:bg-gray-100 text-gray-800 border-gray-300'
                  } disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  🏰 City
                </button>
              </>
            )}
            
            {/* End Turn */}
            {isMyTurn && (gameState.turnPhase === 'main' || (gameState.isSetupPhase && setupPlacement.settlementPlaced && !buildMode)) && (
              <button 
                onClick={handleEndTurn} 
                className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-bold text-lg shadow-lg border-2 border-green-600"
              >
                End Turn ✓
              </button>
            )}
            
            {!isMyTurn && (
              <span className="text-gray-600 italic text-base px-4">Waiting for {currentPlayer.username}...</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
