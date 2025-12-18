import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Leave a game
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

    const game = await prisma.game.findUnique({
      where: { id },
      include: { players: true },
    })

    if (!game) {
      return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    }

    const player = game.players.find(p => p.user_id === user.id)
    if (!player) {
      return NextResponse.json({ error: 'Not in game' }, { status: 400 })
    }

    // If game already started, mark as disconnected instead of removing
    if (game.status === 'PLAYING') {
      await prisma.gamePlayer.update({
        where: { id: player.id },
        data: { is_connected: false },
      })
      return NextResponse.json({ success: true, disconnected: true })
    }

    // Remove player from game
    await prisma.gamePlayer.delete({
      where: { id: player.id },
    })

    // If host leaves, transfer to next player or delete game
    if (game.host_id === user.id) {
      const remainingPlayers = game.players.filter(p => p.user_id !== user.id)
      
      if (remainingPlayers.length === 0) {
        // Delete game if no players left
        await prisma.game.delete({
          where: { id: game.id },
        })
        return NextResponse.json({ success: true, gameDeleted: true })
      } else {
        // Transfer host to first remaining player
        await prisma.game.update({
          where: { id: game.id },
          data: { host_id: remainingPlayers[0].user_id },
        })
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error leaving game:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

