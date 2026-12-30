import { Cpu, Server, Layers, Calendar, Disc } from 'lucide-react'

interface StatusBarProps {
  totalChunks: number
  lastUpdated: string | null
  embeddingModel: string
  llmModel: string
  isConnected: boolean
}

export default function StatusBar({
  totalChunks,
  lastUpdated,
  embeddingModel,
  llmModel,
  isConnected
}: StatusBarProps) {
  
  const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return 'Never'
    try {
      const date = new Date(dateStr)
      return date.toLocaleString()
    } catch {
      return dateStr
    }
  }

  // Clean model name for presentation
  const formatModelName = (modelName: string): string => {
    return modelName.split('/').pop() || modelName
  }

  return (
    <footer className="border-t border-[#232838] bg-[#131722]/80 backdrop-blur-md px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#9AA3B8] sticky bottom-0 z-50">
      <div className="flex items-center gap-6 flex-wrap">
        {/* Connection health indicator */}
        <div className="flex items-center gap-2">
          <Disc className={`w-3.5 h-3.5 ${isConnected ? 'text-[#3DD68C] animate-pulse' : 'text-[#F2545B]'}`} />
          <span className="font-semibold text-white">System:</span>
          <span>{isConnected ? 'ONLINE' : 'OFFLINE'}</span>
        </div>

        {/* Embedding Model */}
        <div className="flex items-center gap-2 border-l border-[#232838] pl-6">
          <Cpu className="w-3.5 h-3.5 text-[#5B8CFF]" />
          <span className="font-semibold text-white">EMBEDDING:</span>
          <span className="text-[#5B8CFF]" title={embeddingModel}>
            {formatModelName(embeddingModel)}
          </span>
        </div>

        {/* LLM Generation Model */}
        <div className="flex items-center gap-2 border-l border-[#232838] pl-6">
          <Server className="w-3.5 h-3.5 text-[#7C5CFF]" />
          <span className="font-semibold text-white">GENERATION:</span>
          <span className="text-[#7C5CFF]" title={llmModel}>
            {formatModelName(llmModel)}
          </span>
        </div>

        {/* Index size (total chunk count) */}
        <div className="flex items-center gap-2 border-l border-[#232838] pl-6">
          <Layers className="w-3.5 h-3.5 text-[#E8EAF0]" />
          <span className="font-semibold text-white">INDEX SIZE:</span>
          <span className="text-white font-bold">{totalChunks} Chunks</span>
        </div>
      </div>

      {/* Last indexing timestamp */}
      <div className="flex items-center gap-2">
        <Calendar className="w-3.5 h-3.5 text-[#5C6478]" />
        <span>LAST INDEXED:</span>
        <span className="text-[#E8EAF0]">{formatDate(lastUpdated)}</span>
      </div>
    </footer>
  )
}
