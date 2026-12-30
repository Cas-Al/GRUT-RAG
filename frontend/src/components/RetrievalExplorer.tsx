import { useState } from 'react'
import { Search, Sliders, ListFilter, AlertTriangle, HelpCircle } from 'lucide-react'
import InspectorPanel from './InspectorPanel'
import type { ChunkResult } from './InspectorPanel'

interface DocumentItem {
  filename: string
}

interface RetrievalExplorerProps {
  documents: DocumentItem[]
}

export default function RetrievalExplorer({ documents }: RetrievalExplorerProps) {
  const [query, setQuery] = useState<string>('')
  const [topK, setTopK] = useState<number>(5)
  const [selectedFile, setSelectedFile] = useState<string>('')
  const [results, setResults] = useState<ChunkResult[]>([])
  const [searching, setSearching] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [lastSearchedQuery, setLastSearchedQuery] = useState<string>('')
  const [useReranker, setUseReranker] = useState<boolean>(false)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) {
      return
    }

    setSearching(true)
    setError(null)
    setResults([])

    try {
      const response = await fetch('http://localhost:8000/query/retrieve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query.trim(),
          top_k: topK,
          source_file: selectedFile || null,
          use_reranker: useReranker,
        }),
      })

      if (!response.ok) {
        const errData = await response.json()
        throw new Error(errData.detail || 'Failed to retrieve context chunks')
      }

      const data = await response.json()
      setResults(data)
      setLastSearchedQuery(query.trim())
    } catch (err: any) {
      setError(err.message || 'Failed to search index')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="grid md:grid-cols-5 gap-6 items-start">
      {/* Parameter Selection / Query Form */}
      <div className="md:col-span-2 bg-[#131722] border border-[#232838] rounded-xl p-6 space-y-6">
        <h3 className="font-semibold text-white text-base flex items-center gap-2 pb-3 border-b border-[#232838]">
          <Search className="w-5 h-5 text-[#5B8CFF]" /> Query Index
        </h3>

        <form onSubmit={handleSearch} className="space-y-5">
          {/* Query input */}
          <div className="space-y-2">
            <label htmlFor="explorer-search-query" className="text-xs font-semibold tracking-wider text-[#9AA3B8] uppercase">
              Search Query
            </label>
            <div className="relative">
              <input
                id="explorer-search-query"
                name="search_query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type your question..."
                className="w-full bg-[#0B0E14] border border-[#232838] hover:border-[#5B8CFF]/30 focus:border-[#5B8CFF] rounded-lg pl-3 pr-10 py-2.5 text-sm text-white placeholder-[#5C6478] focus:outline-none transition-all"
              />
              <button
                type="submit"
                disabled={searching || !query.trim()}
                className="absolute right-1.5 top-1.5 p-1.5 rounded-md bg-[#5B8CFF] hover:bg-[#7AA2FF] text-white disabled:opacity-30 disabled:pointer-events-none cursor-pointer active:scale-95 transition-all"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Top-K Selector */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor="explorer-top-k" className="font-semibold tracking-wider text-[#9AA3B8] uppercase flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" /> Chunks Count (Top K)
              </label>
              <span className="text-[#5B8CFF] font-bold font-mono">{topK} chunks</span>
            </div>
            <input
              id="explorer-top-k"
              name="top_k"
              type="range"
              min="1"
              max="20"
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value))}
              className="w-full h-1 bg-[#232838] rounded-lg appearance-none cursor-pointer accent-[#5B8CFF]"
            />
          </div>

          {/* Document Filter */}
          <div className="space-y-2">
            <label htmlFor="explorer-source-filter" className="text-xs font-semibold tracking-wider text-[#9AA3B8] uppercase flex items-center gap-1.5">
              <ListFilter className="w-3.5 h-3.5" /> Source Metadata Filter
            </label>
            <select
              id="explorer-source-filter"
              name="source_file"
              value={selectedFile}
              onChange={(e) => setSelectedFile(e.target.value)}
              className="w-full bg-[#0B0E14] border border-[#232838] hover:border-[#5B8CFF]/30 focus:border-[#5B8CFF] rounded-lg px-3 py-2 text-sm text-[#E8EAF0] focus:outline-none focus:ring-0 cursor-pointer"
            >
              <option value="">All Documents</option>
              {documents.map((doc) => (
                <option key={doc.filename} value={doc.filename}>
                  {doc.filename}
                </option>
              ))}
            </select>
          </div>

          {/* Reranker Toggle */}
          <div className="flex items-center gap-2 py-1">
            <input
              type="checkbox"
              id="rerank-toggle-explorer"
              checked={useReranker}
              onChange={(e) => setUseReranker(e.target.checked)}
              className="w-4 h-4 bg-[#0B0E14] border-[#232838] rounded text-[#5B8CFF] focus:ring-0 focus:ring-offset-0 accent-[#5B8CFF] cursor-pointer"
            />
            <label
              htmlFor="rerank-toggle-explorer"
              className="text-xs font-semibold text-[#9AA3B8] cursor-pointer select-none uppercase tracking-wider"
            >
              Enable Lexical Reranking
            </label>
          </div>


          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="w-full py-2.5 rounded-lg font-medium text-sm text-center bg-[#5B8CFF] hover:bg-[#7AA2FF] text-white active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 disabled:pointer-events-none"
          >
            {searching ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Search Vector Chunks
          </button>
        </form>

        {error && (
          <div className="bg-[#F2545B]/5 border border-[#F2545B]/20 rounded-lg p-3.5 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#F2545B] shrink-0 mt-0.5" />
            <p className="text-xs text-[#F2545B] leading-normal">{error}</p>
          </div>
        )}

        <div className="bg-[#1B2030]/20 border border-[#232838] rounded-xl p-4 flex gap-3 items-start">
          <HelpCircle className="w-5 h-5 text-[#7C5CFF] shrink-0 mt-0.5" />
          <div className="text-[11px] text-[#9AA3B8] leading-normal">
            <strong className="text-white">RAG Mechanics Info</strong>: Submitting a query embeds the search text using the same local model, runs cosine similarity over FAISS vectors, and maps matches back to SQLite chunk offsets.
          </div>
        </div>
      </div>

      {/* Results View */}
      <div className="md:col-span-3">
        <InspectorPanel results={results} query={lastSearchedQuery} />
      </div>
    </div>
  )
}
