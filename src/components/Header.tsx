'use client'

import { useAuth } from '@/lib/auth-context'
import { useState } from 'react'

interface HeaderProps {
  title: string
  icon?: string
  showOnlineCount?: boolean
}

export default function Header({ title, icon, showOnlineCount = false }: HeaderProps) {
  const { user, profile, signOut } = useAuth()
  const [showMenu, setShowMenu] = useState(false)

  return (
    <header className="h-16 shrink-0 flex items-center justify-between px-6 bg-bg-secondary/50 backdrop-blur-sm border-b border-border-subtle">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-display font-bold text-text-primary drop-shadow-sm flex items-center gap-3">
          {icon && <span className="material-symbols-outlined text-primary text-3xl">{icon}</span>}
          {title}
        </h1>
        
        {showOnlineCount && (
          <>
            <div className="h-6 w-px bg-border mx-2" />
            <div className="flex items-center gap-2 bg-bg-card/50 px-3 py-1 rounded-full border border-border-subtle">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-success" />
              </span>
              <span className="text-sm font-bold text-text-secondary">Online</span>
            </div>
          </>
        )}
      </div>
      
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative hidden md:block">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-text-muted text-lg">
            search
          </span>
          <input
            type="text"
            placeholder="Search players..."
            className="pl-10 pr-4 py-2 bg-bg-card border border-border rounded-lg text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-primary transition-all w-48"
          />
        </div>
        
        {/* Currency */}
        <div className="flex items-center bg-bg-card/50 rounded-full px-1 py-1 pr-4 border border-border-subtle shadow-sm">
          <div className="bg-gold rounded-full p-1 mr-2 text-bg-app shadow-sm">
            <span className="material-symbols-outlined text-sm font-bold">monetization_on</span>
          </div>
          <span className="text-sm font-bold text-gold">0</span>
          <button className="ml-2 w-5 h-5 bg-success hover:bg-success/80 rounded text-bg-app flex items-center justify-center text-xs font-bold transition-colors">
            +
          </button>
        </div>
        
        {/* User info */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-sm font-bold leading-none">
              {profile?.username || user?.email?.split('@')[0] || 'Player'}
            </span>
            <span className="text-xs text-text-muted font-medium">
              Karma: {profile?.karma || 10}/10
            </span>
          </div>
          
          {/* Avatar */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="size-10 rounded-full bg-bg-card border-2 border-border overflow-hidden hover:border-primary transition-colors"
            >
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="material-symbols-outlined text-text-muted text-2xl flex items-center justify-center h-full">
                  person
                </span>
              )}
            </button>
            
            {/* Dropdown Menu */}
            {showMenu && (
              <div className="absolute right-0 top-12 bg-bg-card border border-border rounded-lg shadow-xl py-2 w-48 z-50">
                <a
                  href="/profile"
                  className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-bg-hover transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">person</span>
                  Profile
                </a>
                <a
                  href="/profile"
                  className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-bg-hover transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">settings</span>
                  Settings
                </a>
                <hr className="my-2 border-border" />
                <button
                  onClick={signOut}
                  className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-bg-hover transition-colors w-full text-left text-error"
                >
                  <span className="material-symbols-outlined text-lg">logout</span>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
        
        {/* Notifications */}
        <button className="p-2 rounded-full hover:bg-bg-hover transition-colors relative">
          <span className="material-symbols-outlined">notifications</span>
          <span className="absolute top-2 right-2 size-2 bg-error rounded-full border border-bg-app" />
        </button>
      </div>
    </header>
  )
}
