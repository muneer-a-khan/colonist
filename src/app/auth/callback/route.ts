import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/lobby'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // Get the user
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        // Create or update user in our database
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('id', user.id)
          .single()
        
        if (!existingUser) {
          // Create new user profile
          const username = user.email?.split('@')[0] || `user_${user.id.slice(0, 8)}`
          
          await supabase.from('users').insert({
            id: user.id,
            email: user.email,
            username: username,
            avatar_url: user.user_metadata?.avatar_url || null,
          })
          
          // Create initial player stats
          await supabase.from('player_stats').insert({
            user_id: user.id,
          })
        } else {
          // Update last login
          await supabase
            .from('users')
            .update({ 
              last_login: new Date().toISOString(),
              avatar_url: user.user_metadata?.avatar_url,
            })
            .eq('id', user.id)
        }
      }
      
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Return to login page on error
  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}

