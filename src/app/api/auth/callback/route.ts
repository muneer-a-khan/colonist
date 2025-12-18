import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { user } = await request.json()
    
    if (!user) {
      return NextResponse.json({ error: 'No user provided' }, { status: 400 })
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
    })

    if (!existingUser) {
      // Create new user
      const username = user.email?.split('@')[0] || `user_${user.id.slice(0, 8)}`
      
      await prisma.user.create({
        data: {
          id: user.id,
          email: user.email,
          username: username,
          avatar_url: user.user_metadata?.avatar_url || null,
          stats: {
            create: {},
          },
        },
      })
    } else {
      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: {
          last_login: new Date(),
          avatar_url: user.user_metadata?.avatar_url || existingUser.avatar_url,
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Auth callback error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

