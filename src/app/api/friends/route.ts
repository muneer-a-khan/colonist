import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

// Get all friends and friend requests for the current user
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get accepted friends (both directions)
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { sender_id: user.id, status: 'ACCEPTED' },
          { receiver_id: user.id, status: 'ACCEPTED' },
        ],
      },
      include: {
        sender: {
          select: { id: true, username: true, avatar_url: true, karma: true },
        },
        receiver: {
          select: { id: true, username: true, avatar_url: true, karma: true },
        },
      },
    })

    // Get pending requests received
    const pendingReceived = await prisma.friendship.findMany({
      where: {
        receiver_id: user.id,
        status: 'PENDING',
      },
      include: {
        sender: {
          select: { id: true, username: true, avatar_url: true, karma: true },
        },
      },
    })

    // Get pending requests sent
    const pendingSent = await prisma.friendship.findMany({
      where: {
        sender_id: user.id,
        status: 'PENDING',
      },
      include: {
        receiver: {
          select: { id: true, username: true, avatar_url: true, karma: true },
        },
      },
    })

    // Format friends list
    const friends = friendships.map(f => {
      const friend = f.sender_id === user.id ? f.receiver : f.sender
      return {
        friendshipId: f.id,
        ...friend,
      }
    })

    return NextResponse.json({
      friends,
      pendingReceived: pendingReceived.map(f => ({
        friendshipId: f.id,
        ...f.sender,
        createdAt: f.created_at,
      })),
      pendingSent: pendingSent.map(f => ({
        friendshipId: f.id,
        ...f.receiver,
        createdAt: f.created_at,
      })),
    })
  } catch (error) {
    console.error('Error fetching friends:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Send a friend request
export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { receiverId } = await request.json()

    if (!receiverId) {
      return NextResponse.json({ error: 'Receiver ID required' }, { status: 400 })
    }

    if (receiverId === user.id) {
      return NextResponse.json({ error: 'Cannot friend yourself' }, { status: 400 })
    }

    // Check if friendship already exists
    const existing = await prisma.friendship.findFirst({
      where: {
        OR: [
          { sender_id: user.id, receiver_id: receiverId },
          { sender_id: receiverId, receiver_id: user.id },
        ],
      },
    })

    if (existing) {
      return NextResponse.json({ error: 'Friendship already exists' }, { status: 400 })
    }

    const friendship = await prisma.friendship.create({
      data: {
        sender_id: user.id,
        receiver_id: receiverId,
        status: 'PENDING',
      },
      include: {
        receiver: {
          select: { id: true, username: true, avatar_url: true },
        },
      },
    })

    return NextResponse.json(friendship)
  } catch (error) {
    console.error('Error creating friend request:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

