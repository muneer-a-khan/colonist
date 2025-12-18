'use client'

interface Player {
  id: string
  username: string
  avatar_url: string | null
  color: string
  victoryPoints: number
  resources: {
    lumber: number
    brick: number
    wool: number
    grain: number
    ore: number
  }
  devCards: number
  knights: number
  longestRoad: number
  isCurrentTurn: boolean
  isConnected: boolean
}

interface PlayerPanelProps {
  players: Player[]
  currentPlayerId?: string
}

const colorClasses: Record<string, string> = {
  RED: 'bg-player-red border-player-red',
  BLUE: 'bg-player-blue border-player-blue',
  GREEN: 'bg-player-green border-player-green',
  YELLOW: 'bg-player-yellow border-player-yellow',
  PURPLE: 'bg-player-purple border-player-purple',
  CYAN: 'bg-player-cyan border-player-cyan',
  ORANGE: 'bg-player-orange border-player-orange',
  PINK: 'bg-player-pink border-player-pink',
}

const resourceIcons: Record<string, string> = {
  lumber: '🪵',
  brick: '🧱',
  wool: '🐑',
  grain: '🌾',
  ore: '�ite'
}

export default function PlayerPanel({ players, currentPlayerId }: PlayerPanelProps) {
  return (
    <div className="bg-bg-card rounded-xl border border-border-subtle shadow-lg overflow-hidden">
      <div className="px-4 py-3 bg-bg-secondary border-b border-border-subtle">
        <h3 className="font-display font-bold text-text-primary flex items-center gap-2">
          <span className="material-symbols-outlined text-lg">groups</span>
          Players
        </h3>
      </div>
      
      <div className="divide-y divide-border-subtle">
        {players.map((player, index) => (
          <div 
            key={player.id}
            className={`p-3 transition-colors ${
              player.isCurrentTurn ? 'bg-primary/10 border-l-4 border-l-primary' : ''
            } ${!player.isConnected ? 'opacity-50' : ''}`}
          >
            {/* Player header */}
            <div className="flex items-center gap-3 mb-2">
              <div className={`size-8 rounded-full overflow-hidden border-2 ${colorClasses[player.color]}`}>
                {player.avatar_url ? (
                  <img src={player.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center ${colorClasses[player.color].split(' ')[0]}`}>
                    <span className="text-white text-xs font-bold">{player.username[0]}</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm truncate">{player.username}</span>
                  {player.isCurrentTurn && (
                    <span className="text-xs bg-primary text-bg-app px-1.5 py-0.5 rounded font-bold">
                      Turn
                    </span>
                  )}
                </div>
                <div className="text-xs text-text-muted">
                  {player.victoryPoints} VP
                </div>
              </div>
            </div>
            
            {/* Resources (hidden for opponents, show count) */}
            <div className="flex items-center gap-2 text-xs">
              <div className="flex items-center gap-1 bg-bg-secondary px-2 py-1 rounded">
                <span>🃏</span>
                <span className="font-bold">{player.devCards}</span>
              </div>
              <div className="flex items-center gap-1 bg-bg-secondary px-2 py-1 rounded">
                <span>⚔️</span>
                <span className="font-bold">{player.knights}</span>
              </div>
              <div className="flex items-center gap-1 bg-bg-secondary px-2 py-1 rounded" title="Resource cards">
                <span>📦</span>
                <span className="font-bold">
                  {Object.values(player.resources).reduce((a, b) => a + b, 0)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

