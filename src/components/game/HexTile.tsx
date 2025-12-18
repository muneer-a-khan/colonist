'use client'

interface HexTileProps {
  type: 'forest' | 'pasture' | 'fields' | 'hills' | 'mountains' | 'desert'
  number?: number
  hasRobber?: boolean
  onClick?: () => void
}

const tileColors = {
  forest: 'bg-forest',
  pasture: 'bg-pasture', 
  fields: 'bg-fields',
  hills: 'bg-hills',
  mountains: 'bg-mountains',
  desert: 'bg-desert',
}

const tileIcons = {
  forest: '🌲',
  pasture: '🐑',
  fields: '🌾',
  hills: '🧱',
  mountains: '⛰️',
  desert: '🏜️',
}

const numberProbability: Record<number, number> = {
  2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1
}

export default function HexTile({ type, number, hasRobber, onClick }: HexTileProps) {
  const isRedNumber = number === 6 || number === 8
  const dots = number ? numberProbability[number] : 0
  
  return (
    <div 
      className="hex-tile relative cursor-pointer group"
      onClick={onClick}
      style={{
        width: '100px',
        height: '115px',
        clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
      }}
    >
      {/* Tile background */}
      <div 
        className={`absolute inset-0 ${tileColors[type]} transition-all group-hover:brightness-110`}
        style={{
          clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
        }}
      />
      
      {/* Tile icon */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-3xl opacity-60 select-none">{tileIcons[type]}</span>
      </div>
      
      {/* Number token */}
      {number && !hasRobber && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-amber-100 rounded-full w-10 h-10 flex flex-col items-center justify-center shadow-lg border-2 border-amber-200">
            <span className={`text-lg font-bold leading-none ${isRedNumber ? 'text-red-600' : 'text-gray-800'}`}>
              {number}
            </span>
            <div className="flex gap-0.5 mt-0.5">
              {Array.from({ length: dots }).map((_, i) => (
                <div 
                  key={i} 
                  className={`w-1 h-1 rounded-full ${isRedNumber ? 'bg-red-600' : 'bg-gray-600'}`} 
                />
              ))}
            </div>
          </div>
        </div>
      )}
      
      {/* Robber */}
      {hasRobber && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-gray-800 rounded-full w-8 h-12 shadow-lg flex items-center justify-center">
            <span className="text-xl">🥷</span>
          </div>
        </div>
      )}
    </div>
  )
}

