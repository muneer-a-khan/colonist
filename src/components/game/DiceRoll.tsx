'use client'

import { useState, useEffect } from 'react'

interface DiceRollProps {
  dice?: [number, number]
  isRolling?: boolean
  onClose?: () => void
}

export default function DiceRoll({ dice, isRolling, onClose }: DiceRollProps) {
  const [displayDice, setDisplayDice] = useState<[number, number]>([1, 1])
  const [showResult, setShowResult] = useState(false)
  
  useEffect(() => {
    if (isRolling) {
      setShowResult(false)
      // Animate dice rolling
      const interval = setInterval(() => {
        setDisplayDice([
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1
        ])
      }, 100)
      
      // Stop after 1 second and show result
      setTimeout(() => {
        clearInterval(interval)
        if (dice) {
          setDisplayDice(dice)
          setShowResult(true)
        }
      }, 1000)
      
      return () => clearInterval(interval)
    } else if (dice) {
      setDisplayDice(dice)
      setShowResult(true)
    }
  }, [isRolling, dice])
  
  if (!dice && !isRolling) return null
  
  const total = displayDice[0] + displayDice[1]
  const isRobber = total === 7
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div 
        className="bg-bg-card rounded-2xl p-8 shadow-2xl border border-border-subtle animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center gap-6 mb-4">
          <Die value={displayDice[0]} isRolling={isRolling && !showResult} />
          <Die value={displayDice[1]} isRolling={isRolling && !showResult} />
        </div>
        
        {showResult && (
          <>
            <div className={`text-center text-4xl font-display font-bold mb-2 ${
              isRobber ? 'text-error' : 'text-primary'
            }`}>
              {total}
            </div>
            
            {isRobber && (
              <div className="text-center text-error font-bold flex items-center justify-center gap-2">
                <span className="text-2xl">🥷</span>
                <span>Robber Activated!</span>
              </div>
            )}
            
            <button
              onClick={onClose}
              className="mt-4 w-full bg-primary hover:bg-primary-hover text-bg-app py-2 rounded-lg font-bold transition-colors"
            >
              Continue
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function Die({ value, isRolling }: { value: number; isRolling?: boolean }) {
  const dots = getDotPositions(value)
  
  return (
    <div 
      className={`w-20 h-20 bg-white rounded-xl shadow-lg flex items-center justify-center relative ${
        isRolling ? 'animate-bounce' : ''
      }`}
      style={{ 
        background: 'linear-gradient(135deg, #fff 0%, #f0f0f0 100%)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.2), inset 0 -2px 0 rgba(0,0,0,0.1)'
      }}
    >
      {dots.map((pos, i) => (
        <div
          key={i}
          className="absolute w-3 h-3 bg-gray-800 rounded-full"
          style={{ top: pos.top, left: pos.left }}
        />
      ))}
    </div>
  )
}

function getDotPositions(value: number): { top: string; left: string }[] {
  const positions = {
    center: { top: '50%', left: '50%' },
    topLeft: { top: '25%', left: '25%' },
    topRight: { top: '25%', left: '75%' },
    bottomLeft: { top: '75%', left: '25%' },
    bottomRight: { top: '75%', left: '75%' },
    middleLeft: { top: '50%', left: '25%' },
    middleRight: { top: '50%', left: '75%' },
  }
  
  const layouts: Record<number, { top: string; left: string }[]> = {
    1: [positions.center],
    2: [positions.topRight, positions.bottomLeft],
    3: [positions.topRight, positions.center, positions.bottomLeft],
    4: [positions.topLeft, positions.topRight, positions.bottomLeft, positions.bottomRight],
    5: [positions.topLeft, positions.topRight, positions.center, positions.bottomLeft, positions.bottomRight],
    6: [positions.topLeft, positions.topRight, positions.middleLeft, positions.middleRight, positions.bottomLeft, positions.bottomRight],
  }
  
  return (layouts[value] || []).map(pos => ({
    top: `calc(${pos.top} - 6px)`,
    left: `calc(${pos.left} - 6px)`,
  }))
}

