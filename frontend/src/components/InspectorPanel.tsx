import { useState } from 'react'
import { Layers, FileText, Code, Copy, Check } from 'lucide-react'

export interface ChunkResult {
  id: string
  source_file: string
  chunk_index: number
  text: string
  char_start: number
  char_end: number
  score: number
  pre_rerank_index?: number
  post_rerank_index?: number
}

interface InspectorPanelProps {
  results: ChunkResult[]
  query: string
  systemPrompt?: string | null
  userPrompt?: string | null
  highlightedChunkId?: string | null
}

export default function InspectorPanel({
  results,
  query,
  systemPrompt = null,
  userPrompt = null,
  highlightedChunkId = null
}: InspectorPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<'chunks' | 'prompts'>('chunks')
  const [copiedSystem, setCopiedSystem] = useState(false)
  const [copiedUser, setCopiedUser] = useState(false)

  const copyToClipboard = (text: string, type: 'system' | 'user') => {
    navigator.clipboard.writeText(text)
    if (type === 'system') {
      setCopiedSystem(true)
      setTimeout(() => setCopiedSystem(false), 2000)
    } else {
      setCopiedUser(true)
      setTimeout(() => setCopiedUser(false), 2000)
    }
  }

  const getScoreColorClass = (score: number): string => {
    if (score >= 0.7) return 'text-[#3DD68C] border-[#3DD68C]/30 bg-[#3DD68C]/5'
    if (score >= 0.4) return 'text-[#F5B342] border-[#F5B342]/30 bg-[#F5B342]/5'
    return 'text-[#F2545B] border-[#F2545B]/30 bg-[#F2545B]/5'
  }

  const getScoreBarColor = (score: number): string => {
    if (score >= 0.7) return 'bg-[#3DD68C]'
    if (score >= 0.4) return 'bg-[#F5B342]'
    return 'bg-[#F2545B]'
  }

  return (
    <div className="bg-[#131722] border border-[#232838] rounded-xl p-6 flex flex-col h-full">
      {/* Inspector Panel Title & Tabs */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#232838]">
        <div>
          <h3 className="font-semibold text-white text-base flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#5B8CFF]" /> Pipeline Inspector
          </h3>
          {query && (
            <p className="text-[10px] text-[#9AA3B8] font-mono mt-1">
              Query: "{query.slice(0, 20)}{query.length > 20 ? '...' : ''}"
            </p>
          )}
        </div>
        
        {/* Toggle between Chunks and Prompts */}
        <div className="flex bg-[#0B0E14] p-1 rounded-lg border border-[#232838]">
          <button
            onClick={() => setActiveSubTab('chunks')}
            className={`px-3 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
              activeSubTab === 'chunks'
                ? 'bg-[#1B2030] text-white'
                : 'text-[#9AA3B8] hover:text-white'
            }`}
          >
            Chunks
          </button>
          <button
            onClick={() => setActiveSubTab('prompts')}
            className={`px-3 py-1 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
              activeSubTab === 'prompts'
                ? 'bg-[#1B2030] text-white'
                : 'text-[#9AA3B8] hover:text-white'
            }`}
            disabled={!systemPrompt && !userPrompt}
            title={(!systemPrompt && !userPrompt) ? 'No prompts compiled yet' : ''}
          >
            Prompts Log
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto max-h-[500px] space-y-4 pr-1">
        {activeSubTab === 'chunks' ? (
          results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center text-[#5C6478]">
              <Layers className="w-8 h-8 mb-3 opacity-40" />
              <p className="text-xs">No chunks retrieved. Ask a question to load context.</p>
            </div>
          ) : (
            results.map((chunk, index) => {
              const isHighlighted = highlightedChunkId === chunk.id || highlightedChunkId === `chunk-${index + 1}`
              return (
                <div
                  key={chunk.id}
                  id={`chunk-card-${index + 1}`}
                  className={`border rounded-xl overflow-hidden flex relative transition-all duration-300 ${
                    isHighlighted 
                      ? 'bg-[#5B8CFF]/10 border-[#5B8CFF] shadow-lg shadow-[#5B8CFF]/5 scale-[1.01]' 
                      : 'bg-[#1B2030]/20 border-[#232838]'
                  }`}
                >
                  <div className={`w-1 shrink-0 ${getScoreBarColor(chunk.score)}`} />
                  
                  <div className="p-4 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3 text-[10px] font-mono mb-2 pb-2 border-b border-[#232838]/40">
                      <div className="flex items-center gap-1.5 min-w-0 text-[#9AA3B8]">
                        <FileText className="w-3.5 h-3.5 shrink-0 text-[#5C6478]" />
                        <span className="truncate font-semibold text-white">
                          {chunk.source_file}
                        </span>
                        <span className="text-[#5C6478]">·</span>
                        <span>[ {index + 1} ] CHUNK</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-bold shrink-0 ${getScoreColorClass(chunk.score)}`}>
                        Score: {chunk.score.toFixed(4)}
                      </span>
                    </div>

                    <div className="font-mono text-xs text-[#E8EAF0] leading-relaxed whitespace-pre-wrap select-all bg-[#0B0E14]/40 p-3 rounded-lg border border-[#232838]/40">
                      {chunk.text}
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-[#5C6478] font-mono mt-3">
                      <div className="flex items-center gap-2">
                        <span>ID: {chunk.id.slice(0, 8)}...</span>
                        {chunk.pre_rerank_index !== undefined && chunk.post_rerank_index !== undefined && chunk.pre_rerank_index !== chunk.post_rerank_index && (
                          <span className="px-1.5 py-0.5 rounded bg-[#7C5CFF]/15 border border-[#7C5CFF]/30 text-[#7C5CFF] text-[8px] font-bold">
                            Rank Shift: #{chunk.pre_rerank_index + 1} ➔ #{chunk.post_rerank_index + 1}
                          </span>
                        )}
                      </div>
                      <span>Offsets: [{chunk.char_start} - {chunk.char_end}]</span>
                    </div>
                  </div>
                </div>
              )
            })
          )
        ) : (
          /* Prompts Log Tab */
          <div className="space-y-4">
            {systemPrompt && (
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold tracking-wider text-[#9AA3B8] uppercase flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-[#7C5CFF]" /> System Prompt
                  </span>
                  <button
                    onClick={() => copyToClipboard(systemPrompt, 'system')}
                    className="p-1 rounded bg-[#1B2030] border border-[#232838] hover:bg-[#232838] text-[#9AA3B8] hover:text-white transition-all cursor-pointer"
                    title="Copy System Prompt"
                  >
                    {copiedSystem ? <Check className="w-3 h-3 text-[#3DD68C]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <div className="font-mono text-[10px] text-[#E8EAF0] leading-relaxed whitespace-pre-wrap bg-[#0B0E14] p-3 rounded-lg border border-[#232838] max-h-[160px] overflow-y-auto">
                  {systemPrompt}
                </div>
              </div>
            )}

            {userPrompt && (
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold tracking-wider text-[#9AA3B8] uppercase flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-[#5B8CFF]" /> User Prompt
                  </span>
                  <button
                    onClick={() => copyToClipboard(userPrompt, 'user')}
                    className="p-1 rounded bg-[#1B2030] border border-[#232838] hover:bg-[#232838] text-[#9AA3B8] hover:text-white transition-all cursor-pointer"
                    title="Copy User Prompt"
                  >
                    {copiedUser ? <Check className="w-3 h-3 text-[#3DD68C]" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
                <div className="font-mono text-[10px] text-[#E8EAF0] leading-relaxed whitespace-pre-wrap bg-[#0B0E14] p-3 rounded-lg border border-[#232838] max-h-[220px] overflow-y-auto">
                  {userPrompt}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
