'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { useAuth } from '@/lib/auth-context'

interface Game {
  id: string
  room_code: string
  name: string
  status: string
  max_players: number
  turn_timer: number
  host: {
    id: string
    username: string
    avatar_url: string | null
  }
  players: {
    id: string
    color: string
    user: {
      id: string
      username: string
      avatar_url: string | null
    }
  }[]
}

export default function LobbyPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [games, setGames] = useState<Game[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [joining, setJoining] = useState(false)

  // Fetch games
  useEffect(() => {
    fetchGames()
    // Poll for updates every 5 seconds
    const interval = setInterval(fetchGames, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchGames = async () => {
    try {
      const response = await fetch('/api/games?status=WAITING')
      const data = await response.json()
      setGames(data.games || [])
    } catch (error) {
      console.error('Error fetching games:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleJoinGame = async (gameId: string) => {
    setJoining(true)
    try {
      const response = await fetch(`/api/games/${gameId}/join`, {
        method: 'POST',
      })
      
      if (response.ok) {
        router.push(`/game/${gameId}`)
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to join game')
      }
    } catch (error) {
      console.error('Error joining game:', error)
      alert('Failed to join game')
    } finally {
      setJoining(false)
    }
  }

  const handleJoinByCode = async () => {
    if (!joinCode.trim()) return
    setJoining(true)
    try {
      const response = await fetch(`/api/games/${joinCode.toUpperCase()}/join`, {
        method: 'POST',
      })
      
      if (response.ok) {
        const data = await response.json()
        router.push(`/game/${data.game_id}`)
      } else {
        const data = await response.json()
        alert(data.error || 'Invalid room code')
      }
    } catch (error) {
      console.error('Error joining game:', error)
      alert('Failed to join game')
    } finally {
      setJoining(false)
      setJoinCode('')
    }
  }

  return (
    <>
      <Header title="Game Lobby" icon="hub" showOnlineCount />
      
      <main className="flex-1 flex overflow-hidden p-4 gap-4">
        {/* Main Content - Room List */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          {/* Filters */}
          <div className="bg-bg-card/50 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm border border-border-subtle backdrop-blur-sm">
            <div className="flex gap-2 overflow-x-auto">
              <div className="relative group">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-text-muted group-focus-within:text-text-primary transition-colors">
                  search
                </span>
                <input
                  type="text"
                  placeholder="Search rooms..."
                  className="pl-10 pr-4 py-2 bg-bg-secondary border border-border rounded-lg text-sm text-text-primary placeholder-text-muted focus:outline-none focus:bg-bg-card focus:border-primary transition-all w-48 lg:w-64"
                />
              </div>
              
              <button className="flex items-center gap-2 px-4 py-2 bg-primary text-bg-app font-bold rounded-lg hover:bg-primary-hover transition-colors shadow-lg">
                <span className="material-symbols-outlined text-sm">filter_list</span>
                All Modes
              </button>
              
              <button className="flex items-center gap-2 px-4 py-2 bg-bg-card hover:bg-bg-hover text-text-primary font-bold rounded-lg border border-border transition-colors">
                <span className="material-symbols-outlined text-sm">groups</span>
                6-8 Players
              </button>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={fetchGames}
                className="p-2 bg-bg-card hover:bg-bg-hover rounded-lg text-text-primary border border-border transition-colors"
              >
                <span className="material-symbols-outlined text-xl">refresh</span>
              </button>
            </div>
          </div>

          {/* Room List */}
          <div className="flex-1 bg-bg-card rounded-xl border border-border-subtle shadow-lg overflow-hidden flex flex-col">
            {/* Header */}
            <div className="grid grid-cols-12 gap-4 px-6 py-4 bg-bg-secondary text-xs font-bold text-text-muted uppercase tracking-wider border-b border-border-subtle">
              <div className="col-span-4 lg:col-span-3">Room Name</div>
              <div className="col-span-3 lg:col-span-3">Players</div>
              <div className="col-span-3 lg:col-span-2 hidden md:block">Host</div>
              <div className="col-span-2 lg:col-span-2 hidden lg:block">Timer</div>
              <div className="col-span-5 md:col-span-2 lg:col-span-2 text-right">Action</div>
            </div>
            
            {/* Room Rows */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : games.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-text-muted">
                  <span className="material-symbols-outlined text-5xl mb-2">videogame_asset_off</span>
                  <p className="text-lg font-bold">No games available</p>
                  <p className="text-sm">Create a new room to get started!</p>
                </div>
              ) : (
                games.map((game, idx) => (
                  <GameRow 
                    key={game.id} 
                    game={game} 
                    isAlt={idx % 2 === 0}
                    currentUserId={user?.id}
                    onJoin={() => handleJoinGame(game.id)}
                    joining={joining}
                  />
                ))
              )}
            </div>
          </div>

          {/* Global Chat */}
          <div className="h-48 md:h-56 bg-bg-card rounded-xl border border-border-subtle shadow-lg flex flex-col shrink-0 overflow-hidden">
            <div className="px-4 py-2 bg-bg-secondary flex justify-between items-center border-b border-border-subtle">
              <span className="text-xs font-bold uppercase text-text-muted flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">forum</span>
                Global Chat
              </span>
            </div>
            
            <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1.5 bg-bg-secondary/50">
              <div className="text-sm">
                <span className="text-text-muted text-xs font-mono mr-1">[12:01]</span>
                <span className="font-bold text-gold">System:</span>
                <span className="text-text-secondary ml-1">Welcome to the lobby!</span>
              </div>
            </div>
            
            <div className="p-2 bg-bg-card border-t border-border-subtle">
              <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
                <input
                  type="text"
                  placeholder="Type a message..."
                  className="flex-1 bg-bg-secondary border border-border rounded-lg px-4 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-primary focus:bg-bg-card transition-colors"
                />
                <button
                  type="submit"
                  className="bg-primary hover:bg-primary-hover text-bg-app rounded-lg p-2 transition-colors shadow-sm"
                >
                  <span className="material-symbols-outlined text-sm">send</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="w-full lg:w-[340px] xl:w-[380px] shrink-0 flex flex-col gap-4 overflow-y-auto pb-4">
          {/* Create Room Card */}
          <div className="relative w-full rounded-xl overflow-hidden shadow-lg bg-gradient-to-br from-bg-card to-bg-secondary border border-border-subtle">
            <div className="absolute inset-0 bg-gradient-to-t from-bg-app/90 via-bg-app/50 to-transparent" />
            <div className="relative p-6 pt-16 flex flex-col gap-3 h-full justify-end">
              <span className="absolute top-4 left-4 bg-gold text-bg-app text-[10px] font-extrabold px-2 py-1 rounded shadow-md uppercase tracking-wide">
                Featured
              </span>
              <div>
                <h3 className="text-text-primary text-2xl font-display font-bold leading-tight drop-shadow-md">
                  Host a Match
                </h3>
                <p className="text-text-secondary text-sm mt-1 leading-snug">
                  Create a custom lobby with 6-8 players!
                </p>
              </div>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="mt-2 flex items-center justify-center w-full bg-success hover:bg-success/80 text-bg-app font-extrabold py-3 rounded-lg shadow-lg active:translate-y-[2px] transition-all uppercase tracking-wide"
              >
                <span className="material-symbols-outlined mr-2">add_circle</span>
                Create Room
              </button>
            </div>
          </div>

          {/* Private Room */}
          <div className="bg-bg-card rounded-xl p-5 border border-border-subtle shadow-lg flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-primary/20 p-2 rounded-lg border border-primary/20">
                <span className="material-symbols-outlined text-primary">vpn_key</span>
              </div>
              <div>
                <h3 className="font-bold text-text-primary text-lg font-display">Private Room</h3>
                <p className="text-xs text-text-muted">Enter code to join</p>
              </div>
            </div>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="CODE"
                maxLength={6}
                className="flex-1 bg-bg-secondary border border-border rounded-lg px-3 py-2 text-center uppercase font-mono font-bold tracking-widest text-text-primary focus:outline-none focus:border-primary focus:bg-bg-card placeholder-text-muted"
              />
              <button 
                onClick={handleJoinByCode}
                disabled={!joinCode.trim() || joining}
                className="bg-primary hover:bg-primary-hover text-bg-app rounded-lg px-4 font-bold transition-all shadow-lg disabled:opacity-50"
              >
                <span className="material-symbols-outlined">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Friends Online */}
          <FriendsPanel />
        </div>
      </main>

      {/* Create Room Modal */}
      {showCreateModal && (
        <CreateRoomModal onClose={() => setShowCreateModal(false)} />
      )}
    </>
  )
}

function GameRow({ 
  game, 
  isAlt, 
  currentUserId,
  onJoin,
  joining,
}: { 
  game: Game
  isAlt: boolean
  currentUserId?: string
  onJoin: () => void
  joining: boolean
}) {
  const isFull = game.players.length >= game.max_players
  const isInGame = game.players.some(p => p.user.id === currentUserId)
  const playerColors = getPlayerColors(game.players.length, game.max_players)
  
  return (
    <div className={`grid grid-cols-12 gap-4 px-4 py-3 items-center rounded-lg border transition-all group ${
      isFull 
        ? 'bg-bg-secondary/50 opacity-75 border-transparent' 
        : isAlt 
          ? 'bg-bg-hover/20 hover:bg-bg-hover/40 border-border-subtle/50' 
          : 'bg-transparent hover:bg-bg-hover/30 border-transparent'
    }`}>
      {/* Room Name */}
      <div className="col-span-4 lg:col-span-3 flex flex-col justify-center">
        <div className="flex items-center gap-2">
          <span className="text-text-primary font-bold text-sm lg:text-base">{game.name}</span>
          <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-[10px] font-bold border border-primary/30">
            {game.room_code}
          </span>
        </div>
      </div>
      
      {/* Players */}
      <div className="col-span-3 lg:col-span-3 flex items-center gap-2">
        <div className="flex gap-0.5">
          {playerColors.map((color, i) => (
            <div key={i} className={`w-1.5 h-4 rounded-sm ${color}`} />
          ))}
        </div>
        <span className={`text-xs font-bold ${isFull ? 'text-error' : 'text-text-primary'}`}>
          {isFull ? 'FULL' : `${game.players.length}/${game.max_players}`}
        </span>
      </div>
      
      {/* Host */}
      <div className="col-span-3 lg:col-span-2 hidden md:flex items-center gap-2">
        <div className="size-6 rounded-full bg-bg-secondary overflow-hidden">
          {game.host.avatar_url ? (
            <img src={game.host.avatar_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-text-muted text-sm flex items-center justify-center h-full">person</span>
          )}
        </div>
        <span className="text-xs text-text-secondary truncate">{game.host.username}</span>
      </div>
      
      {/* Timer */}
      <div className="col-span-2 lg:col-span-2 hidden lg:flex items-center gap-1 text-text-muted text-sm font-mono">
        <span className="material-symbols-outlined text-base">timer</span>
        {game.turn_timer}s
      </div>
      
      {/* Action */}
      <div className="col-span-5 md:col-span-2 lg:col-span-2 flex justify-end">
        {isInGame ? (
          <button
            className="bg-primary text-bg-app text-sm font-bold px-4 py-2 rounded uppercase tracking-wide"
          >
            In Game
          </button>
        ) : isFull ? (
          <button
            disabled
            className="bg-transparent border border-border text-text-muted text-sm font-bold px-4 py-2 rounded cursor-not-allowed uppercase tracking-wide"
          >
            Full
          </button>
        ) : (
          <button 
            onClick={onJoin}
            disabled={joining}
            className="bg-success hover:bg-success/80 text-bg-app text-sm font-extrabold px-6 py-2 rounded shadow-lg active:translate-y-[2px] transition-all w-full md:w-auto uppercase tracking-wide disabled:opacity-50"
          >
            Join
          </button>
        )}
      </div>
    </div>
  )
}

function getPlayerColors(current: number, max: number): string[] {
  const filledColors = [
    'bg-player-red shadow-[0_0_5px_rgba(225,29,72,0.5)]',
    'bg-player-blue shadow-[0_0_5px_rgba(37,99,235,0.5)]',
    'bg-player-green shadow-[0_0_5px_rgba(22,163,74,0.5)]',
    'bg-player-yellow shadow-[0_0_5px_rgba(245,158,11,0.5)]',
    'bg-player-purple shadow-[0_0_5px_rgba(124,58,237,0.5)]',
    'bg-player-cyan shadow-[0_0_5px_rgba(6,182,212,0.5)]',
    'bg-player-orange shadow-[0_0_5px_rgba(234,88,12,0.5)]',
    'bg-player-pink shadow-[0_0_5px_rgba(236,72,153,0.5)]',
  ]
  
  const colors: string[] = []
  for (let i = 0; i < max; i++) {
    if (i < current) {
      colors.push(filledColors[i % filledColors.length])
    } else {
      colors.push('bg-bg-secondary')
    }
  }
  return colors
}

function FriendsPanel() {
  const [friends, setFriends] = useState<{id: string; username: string; avatar_url: string | null}[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFriends()
  }, [])

  const fetchFriends = async () => {
    try {
      const response = await fetch('/api/friends')
      const data = await response.json()
      setFriends(data.friends || [])
    } catch (error) {
      console.error('Error fetching friends:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 bg-bg-card rounded-xl border border-border-subtle shadow-lg flex flex-col overflow-hidden min-h-[200px]">
      <div className="p-4 border-b border-border-subtle flex justify-between items-center bg-bg-secondary/50">
        <h3 className="font-bold text-text-primary flex items-center gap-2 font-display">
          <span className="material-symbols-outlined text-success">group</span>
          Friends
        </h3>
        <a href="/profile" className="text-xs font-bold text-primary hover:text-primary-hover transition-colors uppercase">
          Manage
        </a>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : friends.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-text-muted">
            <span className="material-symbols-outlined text-3xl mb-2">person_add</span>
            <p className="text-sm">No friends yet</p>
            <a href="/profile" className="text-xs text-primary hover:underline mt-1">Add friends</a>
          </div>
        ) : (
          friends.map(friend => (
            <div key={friend.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-bg-hover/30 transition-colors">
              <div className="size-8 rounded-full bg-bg-secondary overflow-hidden">
                {friend.avatar_url ? (
                  <img src={friend.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="material-symbols-outlined text-text-muted text-lg flex items-center justify-center h-full">person</span>
                )}
              </div>
              <span className="text-sm font-bold">{friend.username}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

function CreateRoomModal({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [maxPlayers, setMaxPlayers] = useState(6)
  const [turnTimer, setTurnTimer] = useState(60)
  const [creating, setCreating] = useState(false)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setCreating(true)
    try {
      const response = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, maxPlayers, turnTimer }),
      })

      if (response.ok) {
        const game = await response.json()
        router.push(`/game/${game.id}`)
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to create game')
      }
    } catch (error) {
      console.error('Error creating game:', error)
      alert('Failed to create game')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-bg-card rounded-2xl shadow-2xl w-full max-w-md border border-border-subtle">
        <div className="p-6 border-b border-border-subtle">
          <h2 className="text-2xl font-display font-bold text-text-primary">Create Room</h2>
          <p className="text-text-muted text-sm mt-1">Set up your game room</p>
        </div>
        
        <form onSubmit={handleCreate} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-text-secondary mb-2">Room Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter room name..."
              className="w-full bg-bg-secondary border border-border rounded-lg px-4 py-3 text-text-primary placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-text-secondary mb-2">Max Players</label>
            <div className="flex gap-2">
              {[4, 5, 6, 7, 8].map(num => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setMaxPlayers(num)}
                  className={`flex-1 py-3 rounded-lg font-bold transition-colors ${
                    maxPlayers === num 
                      ? 'bg-primary text-bg-app' 
                      : 'bg-bg-secondary text-text-secondary hover:bg-bg-hover'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-bold text-text-secondary mb-2">Turn Timer (seconds)</label>
            <div className="flex gap-2">
              {[30, 60, 90, 120].map(time => (
                <button
                  key={time}
                  type="button"
                  onClick={() => setTurnTimer(time)}
                  className={`flex-1 py-3 rounded-lg font-bold transition-colors ${
                    turnTimer === time 
                      ? 'bg-primary text-bg-app' 
                      : 'bg-bg-secondary text-text-secondary hover:bg-bg-hover'
                  }`}
                >
                  {time}s
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-bg-secondary hover:bg-bg-hover text-text-primary font-bold rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="flex-1 py-3 bg-success hover:bg-success/80 text-bg-app font-bold rounded-lg transition-colors disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
