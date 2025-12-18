'use client'

import HexTile from './HexTile'

// Standard Catan board layout (19 hexes)
const BOARD_LAYOUT = [
  // Row 0: 3 hexes
  { row: 0, tiles: 3, offset: 0 },
  // Row 1: 4 hexes  
  { row: 1, tiles: 4, offset: -0.5 },
  // Row 2: 5 hexes (center)
  { row: 2, tiles: 5, offset: -1 },
  // Row 3: 4 hexes
  { row: 3, tiles: 4, offset: -0.5 },
  // Row 4: 3 hexes
  { row: 4, tiles: 3, offset: 0 },
]

// Standard resource distribution
const TILE_TYPES: ('forest' | 'pasture' | 'fields' | 'hills' | 'mountains' | 'desert')[] = [
  'hills', 'pasture', 'mountains',
  'forest', 'fields', 'pasture', 'hills',
  'fields', 'forest', 'desert', 'forest', 'mountains',
  'forest', 'mountains', 'fields', 'pasture',
  'hills', 'fields', 'pasture'
]

// Number tokens (excluding desert)
const NUMBER_TOKENS = [
  6, 3, 8,
  2, 4, 5, 10,
  5, 9, null, 11, 9,
  10, 3, 6, 12,
  8, 4, 11
]

// Port positions (edge of board)
const PORTS = [
  { position: 'top-left', type: '3:1', rotation: 30 },
  { position: 'top', type: '2:1', resource: 'grain', rotation: 0 },
  { position: 'top-right', type: '3:1', rotation: -30 },
  { position: 'right-top', type: '2:1', resource: 'ore', rotation: -60 },
  { position: 'right-bottom', type: '3:1', rotation: -90 },
  { position: 'bottom-right', type: '2:1', resource: 'wool', rotation: -120 },
  { position: 'bottom', type: '3:1', rotation: 180 },
  { position: 'bottom-left', type: '2:1', resource: 'brick', rotation: 150 },
  { position: 'left', type: '2:1', resource: 'lumber', rotation: 90 },
]

interface GameBoardProps {
  gameState?: {
    robberPosition: number
    settlements: { position: string; player: number }[]
    roads: { position: string; player: number }[]
    cities: { position: string; player: number }[]
  }
  onTileClick?: (index: number) => void
  onVertexClick?: (position: string) => void
  onEdgeClick?: (position: string) => void
}

export default function GameBoard({ 
  gameState, 
  onTileClick,
  onVertexClick,
  onEdgeClick 
}: GameBoardProps) {
  const robberPosition = gameState?.robberPosition ?? 9 // Desert is at index 9
  
  let tileIndex = 0
  
  return (
    <div className="relative flex items-center justify-center">
      {/* Ocean background */}
      <div 
        className="absolute bg-ocean rounded-full"
        style={{ 
          width: '650px', 
          height: '650px',
          boxShadow: 'inset 0 0 60px rgba(0,0,0,0.3)'
        }}
      />
      
      {/* Board container */}
      <div className="relative z-10" style={{ padding: '40px' }}>
        {BOARD_LAYOUT.map((row, rowIndex) => {
          const tiles = []
          for (let i = 0; i < row.tiles; i++) {
            const currentIndex = tileIndex
            const type = TILE_TYPES[currentIndex]
            const number = NUMBER_TOKENS[currentIndex] || undefined
            
            tiles.push(
              <div 
                key={`${rowIndex}-${i}`}
                style={{
                  marginLeft: i === 0 ? `${row.offset * 100}px` : '-1px',
                  marginTop: rowIndex === 0 ? '0' : '-29px',
                }}
              >
                <HexTile
                  type={type}
                  number={number}
                  hasRobber={currentIndex === robberPosition}
                  onClick={() => onTileClick?.(currentIndex)}
                />
              </div>
            )
            tileIndex++
          }
          
          return (
            <div key={rowIndex} className="flex justify-center">
              {tiles}
            </div>
          )
        })}
      </div>
      
      {/* Ports */}
      {PORTS.map((port, index) => (
        <div
          key={index}
          className="absolute bg-amber-100 border-2 border-amber-300 rounded-lg px-2 py-1 text-xs font-bold shadow-md"
          style={{
            transform: `rotate(${port.rotation}deg)`,
            ...getPortPosition(port.position),
          }}
        >
          <div className="flex items-center gap-1">
            <span>🚢</span>
            <span>{port.type}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function getPortPosition(position: string): { top?: string; left?: string; right?: string; bottom?: string } {
  const positions: Record<string, { top?: string; left?: string; right?: string; bottom?: string }> = {
    'top-left': { top: '60px', left: '120px' },
    'top': { top: '30px', left: '50%' },
    'top-right': { top: '60px', right: '120px' },
    'right-top': { top: '150px', right: '40px' },
    'right-bottom': { bottom: '150px', right: '40px' },
    'bottom-right': { bottom: '60px', right: '120px' },
    'bottom': { bottom: '30px', left: '50%' },
    'bottom-left': { bottom: '60px', left: '120px' },
    'left': { top: '50%', left: '40px' },
  }
  return positions[position] || {}
}

