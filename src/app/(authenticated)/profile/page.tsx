'use client'

import { useState, useEffect } from 'react'
import Header from '@/components/Header'
import { useAuth } from '@/lib/auth-context'

interface Friend {
  friendshipId: string
  id: string
  username: string
  avatar_url: string | null
  karma: number
}

interface FriendRequest {
  friendshipId: string
  id: string
  username: string
  avatar_url: string | null
  createdAt: string
}

export default function ProfilePage() {
  const { user, profile } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [friends, setFriends] = useState<Friend[]>([])
  const [pendingReceived, setPendingReceived] = useState<FriendRequest[]>([])
  const [pendingSent, setPendingSent] = useState<FriendRequest[]>([])
  const [stats, setStats] = useState<{
    games_played: number
    games_won: number
    total_points: number
    average_points_per_game: number
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<{id: string; username: string; avatar_url: string | null}[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (user) {
      fetchProfile()
      fetchFriends()
    }
  }, [user])

  const fetchProfile = async () => {
    try {
      const response = await fetch(`/api/users/${user?.id}`)
      if (response.ok) {
        const data = await response.json()
        setStats(data.stats)
      }
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchFriends = async () => {
    try {
      const response = await fetch('/api/friends')
      if (response.ok) {
        const data = await response.json()
        setFriends(data.friends || [])
        setPendingReceived(data.pendingReceived || [])
        setPendingSent(data.pendingSent || [])
      }
    } catch (error) {
      console.error('Error fetching friends:', error)
    }
  }

  const searchUsers = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([])
      return
    }
    
    setSearching(true)
    try {
      const response = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`)
      if (response.ok) {
        const data = await response.json()
        // Filter out current user and existing friends
        const filtered = data.users.filter((u: {id: string}) => 
          u.id !== user?.id && 
          !friends.some(f => f.id === u.id) &&
          !pendingSent.some(p => p.id === u.id) &&
          !pendingReceived.some(p => p.id === u.id)
        )
        setSearchResults(filtered)
      }
    } catch (error) {
      console.error('Error searching users:', error)
    } finally {
      setSearching(false)
    }
  }

  const sendFriendRequest = async (receiverId: string) => {
    try {
      const response = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId }),
      })
      
      if (response.ok) {
        fetchFriends()
        setSearchResults(prev => prev.filter(u => u.id !== receiverId))
      }
    } catch (error) {
      console.error('Error sending friend request:', error)
    }
  }

  const respondToRequest = async (friendshipId: string, action: 'accept' | 'decline') => {
    try {
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      
      if (response.ok) {
        fetchFriends()
      }
    } catch (error) {
      console.error('Error responding to request:', error)
    }
  }

  const removeFriend = async (friendshipId: string) => {
    if (!confirm('Are you sure you want to remove this friend?')) return
    
    try {
      const response = await fetch(`/api/friends/${friendshipId}`, {
        method: 'DELETE',
      })
      
      if (response.ok) {
        fetchFriends()
      }
    } catch (error) {
      console.error('Error removing friend:', error)
    }
  }

  const winRate = stats && stats.games_played > 0 
    ? ((stats.games_won / stats.games_played) * 100).toFixed(1)
    : '0'

  return (
    <>
      <Header title="Profile" icon="account_circle" />
      
      <main className="flex-1 overflow-hidden flex p-6 gap-6">
        {/* Left Sidebar - Profile Navigation */}
        <div className="w-64 flex flex-col gap-1 shrink-0">
          <div className="flex items-center gap-3 mb-6 px-4">
            <div className="size-14 rounded-full bg-bg-card border-2 border-border overflow-hidden">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-4xl text-text-secondary flex items-center justify-center h-full">person</span>
              )}
            </div>
            <div>
              <h2 className="text-xl font-display font-bold">{profile?.username || 'Player'}</h2>
              <p className="text-xs text-text-muted">Karma: {profile?.karma || 10}/10</p>
            </div>
          </div>

          <div className="space-y-1">
            {[
              { id: 'overview', icon: 'person', label: 'Overview' },
              { id: 'friends', icon: 'group', label: 'Friends', badge: pendingReceived.length },
              { id: 'history', icon: 'history', label: 'History' },
              { id: 'settings', icon: 'settings', label: 'Settings' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-4 px-4 py-3 font-medium rounded-lg transition-all border-l-4 ${
                  activeTab === tab.id
                    ? 'bg-bg-card text-text-primary font-bold shadow-md border-primary'
                    : 'hover:bg-bg-card/50 text-text-secondary hover:text-text-primary border-transparent'
                }`}
              >
                <span className="material-symbols-outlined">{tab.icon}</span>
                {tab.label}
                {tab.badge && tab.badge > 0 && (
                  <span className="ml-auto bg-error text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto pr-4">
          {activeTab === 'overview' && (
            <>
              <h2 className="text-3xl font-display font-bold mb-6">Overview</h2>
              
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <StatCard label="Total Games" value={stats?.games_played?.toString() || '0'} />
                <StatCard label="Win %" value={`${winRate}%`} highlight />
                <StatCard label="Karma" value={`${profile?.karma || 10}/10`} />
                <StatCard label="Total Points" value={stats?.total_points?.toString() || '0'} />
              </div>

              {/* Quick Actions */}
              <div className="bg-bg-card rounded-xl p-6 border border-border-subtle mb-8">
                <h3 className="text-xl font-display font-bold mb-4">Quick Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <a
                    href="/lobby"
                    className="flex items-center gap-3 p-4 bg-bg-secondary rounded-lg hover:bg-bg-hover transition-colors"
                  >
                    <span className="material-symbols-outlined text-primary text-2xl">videogame_asset</span>
                    <div>
                      <div className="font-bold">Find a Game</div>
                      <div className="text-xs text-text-muted">Join a lobby</div>
                    </div>
                  </a>
                  <button
                    onClick={() => setActiveTab('friends')}
                    className="flex items-center gap-3 p-4 bg-bg-secondary rounded-lg hover:bg-bg-hover transition-colors text-left"
                  >
                    <span className="material-symbols-outlined text-success text-2xl">group_add</span>
                    <div>
                      <div className="font-bold">Add Friends</div>
                      <div className="text-xs text-text-muted">Invite players</div>
                    </div>
                  </button>
                  <button
                    onClick={() => setActiveTab('settings')}
                    className="flex items-center gap-3 p-4 bg-bg-secondary rounded-lg hover:bg-bg-hover transition-colors text-left"
                  >
                    <span className="material-symbols-outlined text-gold text-2xl">settings</span>
                    <div>
                      <div className="font-bold">Settings</div>
                      <div className="text-xs text-text-muted">Customize profile</div>
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'friends' && (
            <>
              <h2 className="text-3xl font-display font-bold mb-6">Friends</h2>
              
              {/* Search Users */}
              <div className="bg-bg-card rounded-xl p-6 border border-border-subtle mb-6">
                <h3 className="text-lg font-display font-bold mb-4">Add Friends</h3>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-text-muted">
                    search
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      searchUsers(e.target.value)
                    }}
                    placeholder="Search by username..."
                    className="w-full pl-10 pr-4 py-3 bg-bg-secondary border border-border rounded-lg text-text-primary placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
                
                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {searchResults.map(user => (
                      <div key={user.id} className="flex items-center justify-between p-3 bg-bg-secondary rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-full bg-bg-card overflow-hidden">
                            {user.avatar_url ? (
                              <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-text-muted flex items-center justify-center h-full">person</span>
                            )}
                          </div>
                          <span className="font-bold">{user.username}</span>
                        </div>
                        <button
                          onClick={() => sendFriendRequest(user.id)}
                          className="bg-primary hover:bg-primary-hover text-bg-app px-4 py-2 rounded-lg font-bold text-sm transition-colors"
                        >
                          Add Friend
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                {searching && (
                  <div className="mt-4 flex items-center justify-center py-4">
                    <div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>

              {/* Pending Requests */}
              {pendingReceived.length > 0 && (
                <div className="bg-bg-card rounded-xl p-6 border border-border-subtle mb-6">
                  <h3 className="text-lg font-display font-bold mb-4 flex items-center gap-2">
                    <span className="material-symbols-outlined text-warning">notifications</span>
                    Friend Requests ({pendingReceived.length})
                  </h3>
                  <div className="space-y-2">
                    {pendingReceived.map(request => (
                      <div key={request.friendshipId} className="flex items-center justify-between p-3 bg-bg-secondary rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-full bg-bg-card overflow-hidden">
                            {request.avatar_url ? (
                              <img src={request.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-text-muted flex items-center justify-center h-full">person</span>
                            )}
                          </div>
                          <span className="font-bold">{request.username}</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => respondToRequest(request.friendshipId, 'accept')}
                            className="bg-success hover:bg-success/80 text-bg-app px-4 py-2 rounded-lg font-bold text-sm transition-colors"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => respondToRequest(request.friendshipId, 'decline')}
                            className="bg-bg-card hover:bg-bg-hover text-text-secondary px-4 py-2 rounded-lg font-bold text-sm transition-colors"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Friends List */}
              <div className="bg-bg-card rounded-xl p-6 border border-border-subtle">
                <h3 className="text-lg font-display font-bold mb-4">
                  Your Friends ({friends.length})
                </h3>
                {friends.length === 0 ? (
                  <div className="text-center py-8 text-text-muted">
                    <span className="material-symbols-outlined text-5xl mb-2">group_off</span>
                    <p>No friends yet. Search for players above!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {friends.map(friend => (
                      <div key={friend.id} className="flex items-center justify-between p-3 bg-bg-secondary rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-full bg-bg-card overflow-hidden">
                            {friend.avatar_url ? (
                              <img src={friend.avatar_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="material-symbols-outlined text-text-muted flex items-center justify-center h-full">person</span>
                            )}
                          </div>
                          <div>
                            <div className="font-bold">{friend.username}</div>
                            <div className="text-xs text-text-muted">Karma: {friend.karma}/10</div>
                          </div>
                        </div>
                        <button
                          onClick={() => removeFriend(friend.friendshipId)}
                          className="p-2 hover:bg-error/20 rounded-lg transition-colors group"
                          title="Remove friend"
                        >
                          <span className="material-symbols-outlined text-text-muted group-hover:text-error">person_remove</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'history' && (
            <>
              <h2 className="text-3xl font-display font-bold mb-6">Match History</h2>
              <div className="bg-bg-card rounded-xl p-8 border border-border-subtle text-center">
                <span className="material-symbols-outlined text-5xl text-text-muted mb-4">history</span>
                <p className="text-text-muted">No matches played yet</p>
                <a href="/lobby" className="text-primary hover:underline text-sm mt-2 inline-block">
                  Find a game to get started
                </a>
              </div>
            </>
          )}

          {activeTab === 'settings' && (
            <>
              <h2 className="text-3xl font-display font-bold mb-6">Settings</h2>
              <div className="bg-bg-card rounded-xl p-6 border border-border-subtle">
                <h3 className="text-lg font-display font-bold mb-4">Account</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-text-secondary mb-2">Email</label>
                    <input
                      type="email"
                      value={profile?.email || user?.email || ''}
                      disabled
                      className="w-full bg-bg-secondary border border-border rounded-lg px-4 py-3 text-text-muted cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-text-secondary mb-2">Username</label>
                    <input
                      type="text"
                      defaultValue={profile?.username || ''}
                      className="w-full bg-bg-secondary border border-border rounded-lg px-4 py-3 text-text-primary focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <button className="bg-primary hover:bg-primary-hover text-bg-app px-6 py-3 rounded-lg font-bold transition-colors">
                    Save Changes
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  )
}

function StatCard({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-bg-card p-4 rounded-xl text-center shadow-lg hover:bg-bg-hover transition-colors cursor-default border border-border-subtle">
      <div className="text-text-muted text-xs uppercase font-bold tracking-wider mb-1">{label}</div>
      <div className={`text-3xl font-display font-bold ${highlight ? 'text-primary' : ''}`}>{value}</div>
    </div>
  )
}
