import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { PlayerColor } from '@prisma/client'

const ALL_COLORS: PlayerColor[] = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'PURPLE', 'CYAN', 'ORANGE', 'PINK']

// Join a game
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Find game by id or room code
    const game = await prisma.game.findFirst({
      where: {
        OR: [
          { id },
          { room_code: id },
        ],
      },
      include: {
        players: true,
      },
    })

    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    if (game.status !== 'WAITING') {
      return NextResponse.json({ error: 'Game already started' }, { status: 400 })
    }

    if (game.players.length >= game.max_players) {
      return NextResponse.json({ error: 'Game is full' }, { status: 400 })
    }

    // Check if already in game
    const existingPlayer = game.players.find(p => p.user_id === user.id)
    if (existingPlayer) {
      return NextResponse.json({ error: 'Already in game' }, { status: 400 })
    }

    // Get available color
    const takenColors = game.players.map(p => p.color)
    const availableColor = ALL_COLORS.find(c => !takenColors.includes(c))

    if (!availableColor) {
      return NextResponse.json({ error: 'No colors available' }, { status: 400 })
    }

    // Get next turn order
    const nextTurnOrder = game.players.length

    // Add player to game
    const gamePlayer = await prisma.gamePlayer.create({
      data: {
        game_id: game.id,
        user_id: user.id,
        color: availableColor,
        turn_order: nextTurnOrder,
      },
      include: {
        user: {
          select: { id: true, username: true, avatar_url: true },
        },
      },
    })

    return NextResponse.json(gamePlayer)
  } catch (error) {
    console.error('Error joining game:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

