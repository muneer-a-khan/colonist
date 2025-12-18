'use client'

import { useState, useRef, useEffect } from 'react'

interface ChatMessage {
  id: string
  userId: string
  username: string
  color: string
  message: string
  timestamp: string
  type: 'chat' | 'system' | 'trade'
}

interface GameChatProps {
  messages: ChatMessage[]
  onSendMessage: (message: string) => void
}

const colorTextClasses: Record<string, string> = {
  RED: 'text-player-red',
  BLUE: 'text-player-blue',
  GREEN: 'text-player-green',
  YELLOW: 'text-player-yellow',
  PURPLE: 'text-player-purple',
  CYAN: 'text-player-cyan',
  ORANGE: 'text-player-orange',
  PINK: 'text-player-pink',
}

export default function GameChat({ messages, onSendMessage }: GameChatProps) {
  const [input, setInput] = useState('')
  const [isCollapsed, setIsCollapsed] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim()) {
      onSendMessage(input.trim())
      setInput('')
    }
  }
  
  return (
    <div className="bg-bg-card rounded-xl border border-border-subtle shadow-lg overflow-hidden flex flex-col">
      {/* Header */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="px-4 py-2 bg-bg-secondary border-b border-border-subtle flex items-center justify-between hover:bg-bg-hover transition-colors"
      >
        <span className="font-display font-bold text-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-lg">chat</span>
          Chat
        </span>
        <span className="material-symbols-outlined text-sm">
          {isCollapsed ? 'expand_more' : 'expand_less'}
        </span>
      </button>
      
      {!isCollapsed && (
        <>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-48 min-h-32 bg-bg-secondary/30">
            {messages.length === 0 ? (
              <div className="text-center text-text-muted text-xs py-4">
                No messages yet
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="text-sm">
                  {msg.type === 'system' ? (
                    <div className="text-gold text-xs italic">
                      <span className="material-symbols-outlined text-xs mr-1">info</span>
                      {msg.message}
                    </div>
                  ) : msg.type === 'trade' ? (
                    <div className="text-primary text-xs">
                      <span className="material-symbols-outlined text-xs mr-1">swap_horiz</span>
                      {msg.message}
                    </div>
                  ) : (
                    <div>
                      <span className={`font-bold ${colorTextClasses[msg.color] || 'text-text-primary'}`}>
                        {msg.username}:
                      </span>
                      <span className="text-text-secondary ml-1">{msg.message}</span>
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Input */}
          <form onSubmit={handleSubmit} className="p-2 border-t border-border-subtle">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:border-primary transition-colors"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="bg-primary hover:bg-primary-hover disabled:bg-bg-secondary disabled:text-text-muted text-bg-app rounded-lg px-3 transition-colors"
              >
                <span className="material-symbols-outlined text-lg">send</span>
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  )
}

