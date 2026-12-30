import React, { useState } from 'react'
import { Sliders, ListFilter, Settings } from 'lucide-react'
import ChatWindow from './ChatWindow'
import type { Message } from './ChatWindow'
import InspectorPanel from './InspectorPanel'
import type { ChunkResult } from './InspectorPanel'

interface DocumentItem {
  filename: string
}

interface ChatContainerProps {
  documents: DocumentItem[]
}

export default function ChatContainer({ documents }: ChatContainerProps) {
  const [query, setQuery] = useState<string>('')
  const [messages, setMessages] = useState<Message[]>([])
  const [streaming, setStreaming] = useState<boolean>(false)
  const [topK, setTopK] = useState<number>(5)
  const [selectedFile, setSelectedFile] = useState<string>('')
  const [useReranker, setUseReranker] = useState<boolean>(false)
  
  // Inspector panel context states
  const [retrievedChunks, setRetrievedChunks] = useState<ChunkResult[]>([])
  const [systemPrompt, setSystemPrompt] = useState<string | null>(null)
  const [userPrompt, setUserPrompt] = useState<string | null>(null)
  const [highlightedChunkId, setHighlightedChunkId] = useState<string | null>(null)
  const [inspectQuery, setInspectQuery] = useState<string>('')

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim() || streaming) return

    const userText = query.trim()
    setQuery('')
    setStreaming(true)

    // Add user question to chat window
    const userMessage: Message = {
      id: `msg-${Date.now()}-user`,
      sender: 'user',
      text: userText,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])

    // Create an empty placeholder message for assistant responses
    const assistantMsgId = `msg-${Date.now()}-assistant`
    const assistantPlaceholder: Message = {
      id: assistantMsgId,
      sender: 'assistant',
      text: '',
      timestamp: new Date()
    }
    setMessages(prev => [...prev, assistantPlaceholder])

    // Clean current inspector states
    setRetrievedChunks([])
    setSystemPrompt(null)
    setUserPrompt(null)
    setInspectQuery(userText)

    // Establish WebSocket stream connection
    const socket = new WebSocket('ws://localhost:8000/query/stream')

    socket.onopen = () => {
      // Send parameters payload
      socket.send(JSON.stringify({
        query: userText,
        top_k: topK,
        source_file: selectedFile || null,
        use_reranker: useReranker
      }))
    }

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        
        if (data.type === 'metadata') {
          setRetrievedChunks(data.chunks || [])
        } else if (data.type === 'prompt') {
          setSystemPrompt(data.system_prompt)
          setUserPrompt(data.user_prompt)
        } else if (data.type === 'token') {
          setMessages(prev => prev.map(msg => {
            if (msg.id === assistantMsgId) {
              return {
                ...msg,
                text: msg.text + data.text
              }
            }
            return msg
          }))
        } else if (data.type === 'error') {
          // Replace assistant placeholder with the clean error message
          setMessages(prev => prev.map(msg => {
            if (msg.id === assistantMsgId) {
              return {
                ...msg,
                sender: 'system_error',
                text: data.message
              }
            }
            return msg
          }))
          setStreaming(false)
        } else if (data.type === 'done') {
          setStreaming(false)
          socket.close()
        }
      } catch (err) {
        console.error('Error parsing streaming event data:', err)
      }
    }

    socket.onerror = (err) => {
      console.error('WebSocket connection error:', err)
      setMessages(prev => prev.map(msg => {
        if (msg.id === assistantMsgId) {
          return {
            ...msg,
            sender: 'system_error',
            text: 'WebSocket connection failed. Ensure your FastAPI server is online.'
          }
        }
        return msg
      }))
      setStreaming(false)
    }

    socket.onclose = () => {
      setStreaming(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Search Constraints Row */}
      <div className="bg-[#131722] border border-[#232838] rounded-xl p-5 flex flex-wrap items-center justify-between gap-6">
        <h4 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
          <Settings className="w-4.5 h-4.5 text-[#5B8CFF]" /> Chat Filters & Parameters
        </h4>
        
        <div className="flex flex-wrap items-center gap-6">
          {/* Top-K Slider */}
          <div className="flex items-center gap-3">
            <label htmlFor="chat-top-k" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider flex items-center gap-1.5 shrink-0">
              <Sliders className="w-3.5 h-3.5" /> Chunks Limit:
            </label>
            <input
              id="chat-top-k"
              name="top_k"
              type="range"
              min="1"
              max="20"
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value))}
              disabled={streaming}
              className="w-32 h-1 bg-[#232838] rounded-lg appearance-none cursor-pointer accent-[#5B8CFF] disabled:opacity-40"
            />
            <span className="text-xs font-bold text-white font-mono shrink-0">{topK}</span>
          </div>

          {/* Document Select Filter */}
          <div className="flex items-center gap-3">
            <label htmlFor="chat-source-filter" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider flex items-center gap-1.5 shrink-0">
              <ListFilter className="w-3.5 h-3.5" /> Filter File:
            </label>
            <select
              id="chat-source-filter"
              name="source_file"
              value={selectedFile}
              onChange={(e) => setSelectedFile(e.target.value)}
              disabled={streaming}
              className="bg-[#0B0E14] border border-[#232838] hover:border-[#5B8CFF]/30 focus:border-[#5B8CFF] rounded-lg px-3 py-1.5 text-xs text-[#E8EAF0] focus:outline-none focus:ring-0 cursor-pointer disabled:opacity-40"
            >
              <option value="">All Files</option>
              {documents.map((doc) => (
                <option key={doc.filename} value={doc.filename}>
                  {doc.filename}
                </option>
              ))}
            </select>
          </div>

          {/* Reranker Toggle */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="rerank-toggle-chat"
              checked={useReranker}
              onChange={(e) => setUseReranker(e.target.checked)}
              disabled={streaming}
              className="w-4 h-4 bg-[#0B0E14] border-[#232838] rounded text-[#5B8CFF] focus:ring-0 focus:ring-offset-0 accent-[#5B8CFF] cursor-pointer disabled:opacity-40"
            />
            <label
              htmlFor="rerank-toggle-chat"
              className="text-xs font-semibold text-[#9AA3B8] cursor-pointer select-none uppercase tracking-wider"
            >
              Lexical Reranking
            </label>
          </div>

        </div>
      </div>

      {/* Main Side-by-Side Workspace */}
      <div className="grid lg:grid-cols-5 gap-6 items-start">
        {/* Left: Chat Window */}
        <div className="lg:col-span-3">
          <ChatWindow
            messages={messages}
            query={query}
            setQuery={setQuery}
            onSend={handleSend}
            streaming={streaming}
            onCitationHover={setHighlightedChunkId}
          />
        </div>

        {/* Right: Pipeline Inspector */}
        <div className="lg:col-span-2 h-[580px]">
          <InspectorPanel
            results={retrievedChunks}
            query={inspectQuery}
            systemPrompt={systemPrompt}
            userPrompt={userPrompt}
            highlightedChunkId={highlightedChunkId}
          />
        </div>
      </div>
    </div>
  )
}
