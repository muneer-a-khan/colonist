'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

const navItems = [
  { href: '/lobby', icon: 'videogame_asset', label: 'Lobby' },
  { href: '/profile', icon: 'person', label: 'Profile' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { profile, signOut } = useAuth()
  
  return (
    <aside className="w-20 lg:w-24 shrink-0 bg-bg-secondary flex flex-col items-center py-4 gap-6 z-30 shadow-xl border-r border-border-subtle">
      {/* Logo */}
      <Link 
        href="/lobby"
        className="size-12 lg:size-14 bg-primary/20 rounded-xl flex items-center justify-center mb-2 hover:bg-primary/30 transition-colors cursor-pointer border-2 border-primary/30"
      >
        <span className="material-symbols-outlined text-primary text-3xl">hexagon</span>
      </Link>
      
      {/* Navigation */}
      <nav className="flex-1 flex flex-col gap-4 w-full px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all group ${
                isActive 
                  ? 'bg-bg-card shadow-lg text-text-primary border-l-4 border-primary' 
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-card/50 border-l-4 border-transparent'
              }`}
            >
              <span className={`material-symbols-outlined text-3xl transition-transform ${
                isActive ? 'text-primary drop-shadow-md' : 'group-hover:scale-110'
              }`}>
                {item.icon}
              </span>
              <span className="text-[10px] font-bold tracking-wide uppercase">{item.label}</span>
            </Link>
          )
        })}
      </nav>
      
      {/* Bottom section */}
      <div className="flex flex-col items-center gap-4 mb-2">
        {/* Settings */}
        <button className="size-10 rounded-full bg-bg-card hover:bg-bg-hover flex items-center justify-center transition-colors">
          <span className="material-symbols-outlined text-text-secondary text-xl">settings</span>
        </button>
        
        {/* User Avatar */}
        <Link
          href="/profile"
          className="size-10 lg:size-12 rounded-full border-2 border-border overflow-hidden hover:border-primary transition-colors"
        >
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.username}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-bg-card flex items-center justify-center">
              <span className="material-symbols-outlined text-text-muted">person</span>
            </div>
          )}
        </Link>
        
        {/* Sign Out */}
        <button
          onClick={signOut}
          className="size-10 rounded-full bg-bg-card hover:bg-error/20 flex items-center justify-center transition-colors group"
          title="Sign Out"
        >
          <span className="material-symbols-outlined text-text-secondary group-hover:text-error text-xl">logout</span>
        </button>
      </div>
    </aside>
  )
}
