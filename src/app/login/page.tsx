'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const handleGoogleLogin = async () => {
    setLoading(true)
    setError(null)
    
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    
    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-app p-4">
      <div className="w-full max-w-md">
        {/* Logo/Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-20 bg-primary/20 rounded-2xl mb-4 border-2 border-primary/30">
            <span className="material-symbols-outlined text-primary text-5xl">hexagon</span>
          </div>
          <h1 className="text-4xl font-display font-bold text-text-primary mb-2">Catan Clone</h1>
          <p className="text-text-secondary">Play with 6-8 friends online</p>
        </div>

        {/* Login Card */}
        <div className="bg-bg-card rounded-2xl p-8 shadow-xl border border-border-subtle">
          <h2 className="text-2xl font-display font-bold text-text-primary mb-6 text-center">
            Welcome Back
          </h2>

          {error && (
            <div className="bg-error/20 border border-error/30 text-error rounded-lg px-4 py-3 mb-6 text-sm">
              {error}
            </div>
          )}

          {/* Google Sign In */}
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-50 text-gray-800 font-bold py-3 px-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
          >
            {loading ? (
              <div className="size-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="size-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
            )}
            {loading ? 'Signing in...' : 'Continue with Google'}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-border" />
            <span className="text-text-muted text-sm">or</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          {/* Guest Play - TODO: Implement */}
          <button
            disabled
            className="w-full flex items-center justify-center gap-2 bg-bg-secondary hover:bg-bg-hover text-text-secondary font-bold py-3 px-4 rounded-xl transition-all border border-border disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined">person</span>
            Play as Guest
            <span className="text-xs bg-warning/20 text-warning px-2 py-0.5 rounded-full">Soon</span>
          </button>
        </div>

        {/* Info */}
        <div className="mt-6 text-center">
          <p className="text-text-muted text-sm">
            By signing in, you agree to our Terms of Service
          </p>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="bg-bg-card/50 rounded-xl p-4 border border-border-subtle">
            <span className="material-symbols-outlined text-primary text-2xl mb-2">groups</span>
            <p className="text-xs text-text-secondary font-bold">6-8 Players</p>
          </div>
          <div className="bg-bg-card/50 rounded-xl p-4 border border-border-subtle">
            <span className="material-symbols-outlined text-success text-2xl mb-2">bolt</span>
            <p className="text-xs text-text-secondary font-bold">Real-time</p>
          </div>
          <div className="bg-bg-card/50 rounded-xl p-4 border border-border-subtle">
            <span className="material-symbols-outlined text-gold text-2xl mb-2">emoji_events</span>
            <p className="text-xs text-text-secondary font-bold">Leaderboards</p>
          </div>
        </div>
      </div>
    </div>
  )
}

