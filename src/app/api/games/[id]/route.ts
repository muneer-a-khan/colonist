import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Get a specific game
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const game = await prisma.game.findFirst({
      where: {
        OR: [
          { id },
          { room_code: id },
        ],
      },
      include: {
        host: {
          select: { id: true, username: true, avatar_url: true },
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, avatar_url: true, karma: true },
            },
          },
          orderBy: { turn_order: 'asc' },
        },
      },
    })

    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    return NextResponse.json(game)
  } catch (error) {
    console.error('Error fetching game:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Update game (start game, update settings)
export async function PATCH(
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
    const body = await request.json()

    const game = await prisma.game.findUnique({
      where: { id },
      include: { players: true },
    })

    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    // Only host can update game
    if (game.host_id !== user.id) {
      return NextResponse.json({ error: 'Only host can update game' }, { status: 403 })
    }

    const updateData: Record<string, unknown> = {}

    if (body.status) {
      updateData.status = body.status
      if (body.status === 'PLAYING') {
        updateData.started_at = new Date()
      }
      if (body.status === 'FINISHED') {
        updateData.finished_at = new Date()
      }
    }

    if (body.name) updateData.name = body.name
    if (body.maxPlayers) updateData.max_players = body.maxPlayers
    if (body.turnTimer) updateData.turn_timer = body.turnTimer
    if (body.gameState) updateData.game_state = body.gameState
    if (body.winnerId) updateData.winner_id = body.winnerId

    const updated = await prisma.game.update({
      where: { id },
      data: updateData,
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

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating game:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Delete game (only host, only if not started)
export async function DELETE(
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

    const game = await prisma.game.findUnique({
      where: { id },
    })

    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    if (game.host_id !== user.id) {
      return NextResponse.json({ error: 'Only host can delete game' }, { status: 403 })
    }

    if (game.status !== 'WAITING') {
      return NextResponse.json({ error: 'Cannot delete started game' }, { status: 400 })
    }

    await prisma.game.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting game:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

