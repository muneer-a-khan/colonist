'use client'

interface Resources {
  lumber: number
  brick: number  
  wool: number
  grain: number
  ore: number
}

interface ResourcePanelProps {
  resources: Resources
  onTrade?: () => void
}

const resourceData = [
  { key: 'lumber', name: 'Lumber', icon: '🪵', color: 'from-green-700 to-green-800' },
  { key: 'brick', name: 'Brick', icon: '🧱', color: 'from-red-700 to-red-800' },
  { key: 'wool', name: 'Wool', icon: '🐑', color: 'from-lime-600 to-lime-700' },
  { key: 'grain', name: 'Grain', icon: '🌾', color: 'from-yellow-600 to-yellow-700' },
  { key: 'ore', name: 'Ore', icon: '🪨', color: 'from-gray-600 to-gray-700' },
]

export default function ResourcePanel({ resources, onTrade }: ResourcePanelProps) {
  const totalResources = Object.values(resources).reduce((a, b) => a + b, 0)
  
  return (
    <div className="flex items-center gap-2 bg-bg-card/80 backdrop-blur-sm rounded-xl p-3 border border-border-subtle shadow-lg">
      {resourceData.map(({ key, name, icon, color }) => {
        const count = resources[key as keyof Resources]
        return (
          <div 
            key={key}
            className={`relative flex flex-col items-center justify-center w-16 h-20 rounded-lg bg-gradient-to-b ${color} shadow-md transition-transform hover:scale-105 cursor-default`}
            title={name}
          >
            <span className="text-2xl mb-1">{icon}</span>
            <span className="text-white font-bold text-lg leading-none">{count}</span>
            <span className="absolute -top-1 -right-1 bg-bg-app text-xs font-bold px-1.5 rounded-full border border-border">
              {count}
            </span>
          </div>
        )
      })}
      
      <div className="h-16 w-px bg-border mx-2" />
      
      {/* Total */}
      <div className="flex flex-col items-center justify-center text-text-secondary">
        <span className="text-xs font-bold uppercase">Total</span>
        <span className="text-2xl font-bold text-text-primary">{totalResources}</span>
      </div>
      
      {/* Trade button */}
      <button
        onClick={onTrade}
        className="ml-2 bg-primary hover:bg-primary-hover text-bg-app px-4 py-2 rounded-lg font-bold transition-colors flex items-center gap-2"
      >
        <span className="material-symbols-outlined text-lg">swap_horiz</span>
        Trade
      </button>
    </div>
  )
}

