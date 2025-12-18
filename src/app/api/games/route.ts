import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { PlayerColor } from '@prisma/client'

// Generate a random room code
function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

// Get available colors for a game
const ALL_COLORS: PlayerColor[] = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'CYAN', 'ORANGE', 'PINK']

// Get all games (lobby list)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'WAITING'

    const games = await prisma.game.findMany({
      where: {
        status: status as 'WAITING' | 'STARTING' | 'PLAYING' | 'PAUSED' | 'FINISHED',
      },
      include: {
        host: {
          select: { id: true, username: true, avatar_url: true },
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar_url: true },
            },
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: 50,
    })

    return NextResponse.json({ games })
  } catch (error) {
    console.error('Error fetching games:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Create a new game room
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, maxPlayers = 6, turnTimer = 60 } = body

    if (!name) {
      return NextResponse.json({ error: 'Game name required' }, { status: 400 })
    }

    if (maxPlayers < 3 || maxPlayers > 8) {
      return NextResponse.json({ error: 'Max players must be between 3 and 8' }, { status: 400 })
    }

    // Generate unique room code
    let roomCode = generateRoomCode()
    let attempts = 0
    while (attempts < 10) {
      const existing = await prisma.game.findUnique({ where: { room_code: roomCode } })
      if (!existing) break
      roomCode = generateRoomCode()
      attempts++
    }

    // Create game with host as first player
    const game = await prisma.game.create({
      data: {
        room_code: roomCode,
        name,
        max_players: maxPlayers,
        turn_timer: turnTimer,
        host_id: user.id,
        players: {
          create: {
            user_id: user.id,
            color: 'RED',
            turn_order: 0,
          },
        },
      },
      include: {
        host: {
          select: { id: true, username: true, avatar_url: true },
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar_url: true },
            },
          },
        },
      },
    })

    return NextResponse.json(game)
  } catch (error) {
    console.error('Error creating game:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

