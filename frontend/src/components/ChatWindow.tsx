import React, { useEffect, useRef } from 'react'
import { Send, User, Sparkles, MessageSquare, AlertCircle } from 'lucide-react'

export interface Message {
  id: string
  sender: 'user' | 'assistant' | 'system_error'
  text: string
  timestamp: Date
}

interface ChatWindowProps {
  messages: Message[]
  query: string
  setQuery: (val: string) => void
  onSend: (e: React.FormEvent) => void
  streaming: boolean
  onCitationHover: (citationId: string | null) => void
}

export default function ChatWindow({
  messages,
  query,
  setQuery,
  onSend,
  streaming,
  onCitationHover
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Helper to parse citations (e.g. [1], [2]) into interactive elements
  const renderMessageContent = (text: string) => {
    const regex = /\[(\d+)\]/g
    const parts = []
    let lastIndex = 0
    let match

    while ((match = regex.exec(text)) !== null) {
      const matchIndex = match.index
      const citationNumber = match[1]

      if (matchIndex > lastIndex) {
        parts.push(text.slice(lastIndex, matchIndex))
      }

      parts.push(
        <button
          key={`${matchIndex}-${citationNumber}`}
          onMouseEnter={() => onCitationHover(`chunk-${citationNumber}`)}
          onMouseLeave={() => onCitationHover(null)}
          onClick={() => {
            const cardEl = document.getElementById(`chunk-card-${citationNumber}`)
            if (cardEl) {
              cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
            }
          }}
          className="text-[#5B8CFF] hover:text-[#7AA2FF] font-bold mx-0.5 align-super text-[10px] cursor-pointer hover:underline focus:outline-none"
          title={`Scroll to retrieved Chunk #${citationNumber}`}
        >
          [{citationNumber}]
        </button>
      )
      lastIndex = regex.lastIndex
    }

    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex))
    }

    return parts.length > 0 ? parts : text
  }

  return (
    <div className="bg-[#131722] border border-[#232838] rounded-xl flex flex-col h-[580px]">
      {/* Panel Header */}
      <div className="px-6 py-4 border-b border-[#232838] flex items-center justify-between">
        <h3 className="font-semibold text-white text-base flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#5B8CFF]" /> Conversational Q&A
        </h3>
        {streaming && (
          <span className="flex items-center gap-1.5 text-xs text-[#5B8CFF] font-mono font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5B8CFF] animate-ping" />
            Claude is writing...
          </span>
        )}
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-[#5C6478] max-w-sm mx-auto">
            <Sparkles className="w-10 h-10 mb-4 text-[#7C5CFF] opacity-50 animate-pulse" />
            <h4 className="text-white font-semibold text-sm mb-1">Start a Conversation</h4>
            <p className="text-xs leading-relaxed">
              Ask a question about your ingested documents. The assistant will retrieve relevant chunks and output a citation-grounded response.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.sender === 'user'
            const isError = msg.sender === 'system_error'
            
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${
                  isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border ${
                  isUser 
                    ? 'bg-[#5B8CFF]/15 border-[#5B8CFF]/30 text-[#5B8CFF]' 
                    : isError 
                      ? 'bg-[#F2545B]/15 border-[#F2545B]/30 text-[#F2545B]'
                      : 'bg-[#7C5CFF]/15 border-[#7C5CFF]/30 text-[#7C5CFF]'
                }`}>
                  {isUser ? <User className="w-4 h-4" /> : isError ? <AlertCircle className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div className={`p-4 rounded-xl text-sm leading-relaxed border ${
                  isUser 
                    ? 'bg-[#1B2030] border-[#232838] text-white' 
                    : isError
                      ? 'bg-[#F2545B]/5 border-[#F2545B]/20 text-[#F2545B]'
                      : 'bg-[#0B0E14] border-[#232838] text-[#E8EAF0]'
                }`}>
                  <p className="whitespace-pre-wrap">
                    {isUser || isError ? msg.text : renderMessageContent(msg.text)}
                  </p>
                  <span className="block text-[9px] text-[#5C6478] font-mono mt-2 text-right">
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={onSend} className="p-4 border-t border-[#232838] bg-[#0B0E14]/40 flex gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={streaming}
          placeholder="Ask a question about the document data..."
          className="flex-1 bg-[#0B0E14] border border-[#232838] hover:border-[#5B8CFF]/30 focus:border-[#5B8CFF] rounded-lg px-4 py-2.5 text-sm text-white placeholder-[#5C6478] focus:outline-none transition-all disabled:opacity-50 disabled:pointer-events-none"
        />
        <button
          type="submit"
          disabled={streaming || !query.trim()}
          className="px-4 py-2.5 rounded-lg bg-[#5B8CFF] hover:bg-[#7AA2FF] text-white disabled:opacity-40 disabled:pointer-events-none active:scale-95 transition-all flex items-center gap-2 cursor-pointer font-semibold text-xs shadow-md"
        >
          <Send className="w-3.5 h-3.5" />
          Send
        </button>
      </form>
    </div>
  )
}
