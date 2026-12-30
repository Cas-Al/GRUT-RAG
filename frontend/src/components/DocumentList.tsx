import { useState } from 'react'
import { FileText, Trash2, Database, Loader2, ChevronDown, ChevronUp, Layers } from 'lucide-react'

export interface DocumentInfo {
  filename: string
  size_bytes: number
  content_preview: string
  chunk_count: number
}

interface ChunkInfo {
  id: string
  source_file: string
  chunk_index: number
  text: string
  char_start: number
  char_end: number
}

interface DocumentListProps {
  documents: DocumentInfo[]
  loading: boolean
  onDeleteSuccess: () => void
}

export default function DocumentList({ documents, loading, onDeleteSuccess }: DocumentListProps) {
  const [deletingFile, setDeletingFile] = useState<string | null>(null)
  const [expandedFile, setExpandedFile] = useState<string | null>(null)
  const [chunks, setChunks] = useState<ChunkInfo[]>([])
  const [loadingChunks, setLoadingChunks] = useState<boolean>(false)

  const handleDelete = async (filename: string, e: React.MouseEvent) => {
    e.stopPropagation() // Prevent row expansion when clicking delete
    if (!window.confirm(`Are you sure you want to delete "${filename}"? This will remove it from the knowledge base.`)) {
      return
    }
    setDeletingFile(filename)
    try {
      const response = await fetch(`http://localhost:8000/ingest/documents/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      })
      if (!response.ok) {
        throw new Error('Failed to delete document')
      }
      if (expandedFile === filename) {
        setExpandedFile(null)
      }
      onDeleteSuccess()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete file')
    } finally {
      setDeletingFile(null)
    }
  }

  const toggleExpand = async (filename: string) => {
    if (expandedFile === filename) {
      setExpandedFile(null)
      setChunks([])
      return
    }

    setExpandedFile(filename)
    setLoadingChunks(true)
    setChunks([])

    try {
      const response = await fetch(`http://localhost:8000/ingest/documents/${encodeURIComponent(filename)}/chunks`)
      if (!response.ok) {
        throw new Error('Failed to fetch chunks')
      }
      const data = await response.json()
      setChunks(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingChunks(false)
    }
  }

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    const kb = bytes / 1024
    if (kb < 1024) return `${kb.toFixed(1)} KB`
    return `${(kb / 1024).toFixed(1)} MB`
  }

  const getFileExtension = (name: string): string => {
    return name.split('.').pop()?.toUpperCase() || ''
  }

  return (
    <div className="bg-[#131722] border border-[#232838] rounded-xl p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-white text-base flex items-center gap-2">
          <Database className="w-5 h-5 text-[#7C5CFF]" /> Knowledge Base ({documents.length})
        </h3>
      </div>

      <p className="text-xs text-[#9AA3B8] mb-6">
        Manage files in your storage. Click a file card to expand and preview its extracted chunks.
      </p>

      {/* Main List Area */}
      <div className="flex-1 overflow-y-auto max-h-[480px] space-y-3.5 pr-1">
        {loading ? (
          // Loading Skeleton
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse bg-[#1B2030]/50 border border-[#232838] rounded-xl p-4 flex items-center gap-4">
                <div className="w-10 h-10 bg-[#1B2030] rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-[#1B2030] rounded w-1/3" />
                  <div className="h-3 bg-[#1B2030] rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : documents.length === 0 ? (
          // Empty State
          <div className="flex flex-col items-center justify-center py-12 text-center border border-dashed border-[#232838] bg-[#1B2030]/10 rounded-xl px-4">
            <Database className="w-8 h-8 text-[#5C6478] mb-3" />
            <p className="text-sm font-medium text-[#E8EAF0]">No documents ingested yet</p>
            <p className="text-xs text-[#9AA3B8] mt-1 max-w-[240px]">
              Drag a file into the upload zone to start populating your index.
            </p>
          </div>
        ) : (
          // Active List
          documents.map(doc => {
            const isExpanded = expandedFile === doc.filename
            return (
              <div
                key={doc.filename}
                className={`bg-[#1B2030]/30 border rounded-xl overflow-hidden transition-all duration-150 ${
                  isExpanded ? 'border-[#5B8CFF]/50 bg-[#1B2030]/50' : 'border-[#232838] hover:border-[#5B8CFF]/20 hover:bg-[#1B2030]/60'
                }`}
              >
                {/* Header Row */}
                <div 
                  onClick={() => toggleExpand(doc.filename)}
                  className="p-4 flex items-start justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="bg-[#1B2030] border border-[#232838] text-[#5B8CFF] font-bold text-xs p-2.5 rounded-lg flex flex-col items-center justify-center shrink-0 w-12 h-12">
                      <FileText className="w-4 h-4 text-[#9AA3B8] mb-0.5" />
                      <span className="text-[9px] text-[#5C6478] leading-none">{getFileExtension(doc.filename)}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-sm text-white truncate max-w-[180px] m-0" title={doc.filename}>
                          {doc.filename}
                        </h4>
                        <span className="text-[10px] bg-[#1B2030] border border-[#232838] text-[#9AA3B8] px-1.5 py-0.5 rounded shrink-0">
                          {formatSize(doc.size_bytes)}
                        </span>
                        <span className="text-[10px] bg-[#7C5CFF]/10 border border-[#7C5CFF]/20 text-[#7C5CFF] px-1.5 py-0.5 rounded shrink-0 flex items-center gap-1 font-mono">
                          <Layers className="w-3 h-3" /> {doc.chunk_count} Chunks
                        </span>
                      </div>

                      <p className="text-[11px] font-mono text-[#9AA3B8] mt-1.5 leading-relaxed truncate max-w-md bg-[#0B0E14] px-2 py-0.5 rounded border border-[#232838]/60">
                        {doc.content_preview}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-center shrink-0">
                    {deletingFile === doc.filename ? (
                      <div className="p-2 text-[#F2545B] animate-spin">
                        <Loader2 className="w-4 h-4" />
                      </div>
                    ) : (
                      <button
                        onClick={(e) => handleDelete(doc.filename, e)}
                        className="p-2 rounded-lg bg-transparent border border-transparent hover:border-[#F2545B]/20 text-[#5C6478] hover:text-[#F2545B] hover:bg-[#F2545B]/5 transition-all cursor-pointer"
                        title={`Delete ${doc.filename}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    
                    <div className="text-[#9AA3B8]">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Collapsible Chunk Explorer */}
                {isExpanded && (
                  <div className="border-t border-[#232838]/80 bg-[#0B0E14]/40 p-4 space-y-3">
                    <h5 className="text-xs font-semibold text-white tracking-wide uppercase mb-2">Chunk Explorer</h5>
                    
                    {loadingChunks ? (
                      <div className="flex items-center justify-center py-6 text-[#9AA3B8] gap-2 text-xs">
                        <Loader2 className="w-4 h-4 animate-spin text-[#5B8CFF]" /> Loading chunks...
                      </div>
                    ) : chunks.length === 0 ? (
                      <p className="text-xs text-[#5C6478] py-2">No chunks found.</p>
                    ) : (
                      <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                        {chunks.map(chunk => (
                          <div 
                            key={chunk.id} 
                            className="bg-[#131722]/60 border border-[#232838]/80 rounded-lg p-3 text-xs"
                          >
                            <div className="flex justify-between text-[10px] text-[#9AA3B8] font-mono border-b border-[#232838]/40 pb-1.5 mb-1.5">
                              <span className="text-[#7C5CFF] font-semibold">CHUNK #{chunk.chunk_index + 1}</span>
                              <span>Offsets: [{chunk.char_start} - {chunk.char_end}]</span>
                            </div>
                            <p className="font-mono text-[#E8EAF0] leading-relaxed whitespace-pre-wrap select-all">
                              {chunk.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
