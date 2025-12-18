'use client'

import { useState } from 'react'

interface ActionPanelProps {
  isMyTurn: boolean
  hasRolled: boolean
  canBuild: {
    road: boolean
    settlement: boolean
    city: boolean
    devCard: boolean
  }
  onRollDice: () => void
  onBuildRoad: () => void
  onBuildSettlement: () => void
  onBuildCity: () => void
  onBuyDevCard: () => void
  onEndTurn: () => void
  turnTimer?: number
  currentAction?: string
}

const buildCosts = {
  road: { lumber: 1, brick: 1 },
  settlement: { lumber: 1, brick: 1, wool: 1, grain: 1 },
  city: { grain: 2, ore: 3 },
  devCard: { wool: 1, grain: 1, ore: 1 },
}

export default function ActionPanel({
  isMyTurn,
  hasRolled,
  canBuild,
  onRollDice,
  onBuildRoad,
  onBuildSettlement,
  onBuildCity,
  onBuyDevCard,
  onEndTurn,
  turnTimer = 60,
  currentAction,
}: ActionPanelProps) {
  const [showBuildMenu, setShowBuildMenu] = useState(false)
  
  return (
    <div className="bg-bg-card rounded-xl border border-border-subtle shadow-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {isMyTurn && (
            <div className="flex items-center gap-2 bg-primary/20 text-primary px-3 py-1.5 rounded-lg">
              <span className="material-symbols-outlined text-lg animate-pulse">casino</span>
              <span className="font-bold">Your Turn</span>
            </div>
          )}
          {currentAction && (
            <div className="text-sm text-text-secondary">
              {currentAction}
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-2 bg-bg-secondary px-3 py-1.5 rounded-lg">
          <span className="material-symbols-outlined text-warning">timer</span>
          <span className="font-mono font-bold text-lg">
            {Math.floor(turnTimer / 60)}:{(turnTimer % 60).toString().padStart(2, '0')}
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        {/* Roll Dice */}
        <button
          onClick={onRollDice}
          disabled={!isMyTurn || hasRolled}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold transition-all ${
            isMyTurn && !hasRolled
              ? 'bg-success hover:bg-success/80 text-bg-app shadow-lg animate-pulse-glow'
              : 'bg-bg-secondary text-text-muted cursor-not-allowed'
          }`}
        >
          <span className="material-symbols-outlined text-2xl">casino</span>
          Roll Dice
        </button>
        
        {/* Build Menu */}
        <div className="relative">
          <button
            onClick={() => setShowBuildMenu(!showBuildMenu)}
            disabled={!isMyTurn || !hasRolled}
            className={`flex items-center gap-2 px-4 py-3 rounded-lg font-bold transition-all ${
              isMyTurn && hasRolled
                ? 'bg-primary hover:bg-primary-hover text-bg-app'
                : 'bg-bg-secondary text-text-muted cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined">construction</span>
            Build
            <span className="material-symbols-outlined text-sm">
              {showBuildMenu ? 'expand_less' : 'expand_more'}
            </span>
          </button>
          
          {showBuildMenu && isMyTurn && hasRolled && (
            <div className="absolute bottom-full left-0 mb-2 bg-bg-card border border-border rounded-lg shadow-xl p-2 w-64 z-50">
              <BuildOption
                label="Road"
                icon="road"
                cost="1 🪵 + 1 🧱"
                enabled={canBuild.road}
                onClick={() => { onBuildRoad(); setShowBuildMenu(false) }}
              />
              <BuildOption
                label="Settlement"
                icon="home"
                cost="1 🪵 + 1 🧱 + 1 🐑 + 1 🌾"
                enabled={canBuild.settlement}
                onClick={() => { onBuildSettlement(); setShowBuildMenu(false) }}
              />
              <BuildOption
                label="City"
                icon="location_city"
                cost="2 🌾 + 3 🪨"
                enabled={canBuild.city}
                onClick={() => { onBuildCity(); setShowBuildMenu(false) }}
              />
              <BuildOption
                label="Development Card"
                icon="style"
                cost="1 🐑 + 1 🌾 + 1 🪨"
                enabled={canBuild.devCard}
                onClick={() => { onBuyDevCard(); setShowBuildMenu(false) }}
              />
            </div>
          )}
        </div>
        
        {/* End Turn */}
        <button
          onClick={onEndTurn}
          disabled={!isMyTurn || !hasRolled}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg font-bold transition-all ${
            isMyTurn && hasRolled
              ? 'bg-warning hover:bg-warning/80 text-bg-app'
              : 'bg-bg-secondary text-text-muted cursor-not-allowed'
          }`}
        >
          <span className="material-symbols-outlined">skip_next</span>
          End Turn
        </button>
      </div>
    </div>
  )
}

function BuildOption({
  label,
  icon,
  cost,
  enabled,
  onClick,
}: {
  label: string
  icon: string
  cost: string
  enabled: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      disabled={!enabled}
      className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors ${
        enabled
          ? 'hover:bg-bg-hover cursor-pointer'
          : 'opacity-50 cursor-not-allowed'
      }`}
    >
      <div className={`size-10 rounded-lg flex items-center justify-center ${
        enabled ? 'bg-primary/20 text-primary' : 'bg-bg-secondary text-text-muted'
      }`}>
        <span className="material-symbols-outlined">{icon}</span>
      </div>
      <div className="flex-1 text-left">
        <div className="font-bold text-sm">{label}</div>
        <div className="text-xs text-text-muted">{cost}</div>
      </div>
    </button>
  )
}

