import React, { useState, useEffect } from 'react'
import { Settings, Save, RefreshCw, AlertTriangle, CheckCircle, HelpCircle, Eye, EyeOff } from 'lucide-react'

interface SettingsPanelProps {
  onSettingsSaved: () => void
}

export default function SettingsPanel({ onSettingsSaved }: SettingsPanelProps) {
  // Config states
  const [apiTitle, setApiTitle] = useState<string>('Grut RAG')
  const [anthropicApiKey, setAnthropicApiKey] = useState<string>('')
  const [geminiApiKey, setGeminiApiKey] = useState<string>('')
  const [showGeminiKey, setShowGeminiKey] = useState<boolean>(false)
  const [chunkSize, setChunkSize] = useState<number>(512)
  const [chunkOverlap, setChunkOverlap] = useState<number>(50)
  const [chunkerStrategy, setChunkerStrategy] = useState<'fixed' | 'recursive'>('fixed')
  const [topK, setTopK] = useState<number>(5)
  const [embeddingModel, setEmbeddingModel] = useState<string>('sentence-transformers/all-MiniLM-L6-v2')
  const [llmModel, setLlmModel] = useState<string>('claude-3-5-sonnet-20241022')
  const [useReranker, setUseReranker] = useState<boolean>(false)

  // System states
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [reindexing, setReindexing] = useState<boolean>(false)
  const [showApiKey, setShowApiKey] = useState<boolean>(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [reindexStats, setReindexStats] = useState<{ docs: number; chunks: number } | null>(null)

  const fetchSettings = async () => {
    setLoading(true)
    try {
      const response = await fetch('http://localhost:8000/admin/settings')
      if (response.ok) {
        const data = await response.json()
        setApiTitle(data.api_title)
        setAnthropicApiKey(data.anthropic_api_key)
        setGeminiApiKey(data.gemini_api_key || '')
        setChunkSize(data.pipeline.chunk_size)
        setChunkOverlap(data.pipeline.chunk_overlap)
        setChunkerStrategy(data.pipeline.chunker_strategy)
        setTopK(data.pipeline.top_k)
        setEmbeddingModel(data.pipeline.embedding_model)
        setLlmModel(data.pipeline.llm_model)
        setUseReranker(data.pipeline.use_reranker)
      }
    } catch (err) {
      console.error('Failed to fetch admin settings:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFeedback(null)
    setReindexStats(null)

    try {
      const response = await fetch('http://localhost:8000/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_title: apiTitle,
          anthropic_api_key: anthropicApiKey,
          gemini_api_key: geminiApiKey,
          pipeline: {
            chunk_size: chunkSize,
            chunk_overlap: chunkOverlap,
            chunker_strategy: chunkerStrategy,
            top_k: topK,
            embedding_model: embeddingModel,
            llm_model: llmModel,
            use_reranker: useReranker,
          },
        }),
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err.detail || 'Failed to save settings')
      }

      setFeedback({ type: 'success', message: 'Settings saved to config.yaml. Any entered API keys apply in memory only.' })
      onSettingsSaved()
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Error saving settings.' })
    } finally {
      setSaving(false)
    }
  }

  const handleRebuildIndex = async () => {
    setReindexing(true)
    setFeedback(null)
    setReindexStats(null)

    try {
      const response = await fetch('http://localhost:8000/admin/reindex', {
        method: 'POST',
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err.detail || 'Index rebuild failed')
      }

      const data = await response.json()
      setReindexStats({
        docs: data.documents_reindexed,
        chunks: data.total_chunks,
      })
      setFeedback({ type: 'success', message: 'Index rebuild completed successfully.' })
      onSettingsSaved()
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Error rebuilding index.' })
    } finally {
      setReindexing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center text-[#5C6478]">
        <RefreshCw className="w-8 h-8 mb-3 animate-spin text-[#5B8CFF]" />
        <p className="text-xs">Loading configuration settings...</p>
      </div>
    )
  }

  return (
    <div className="grid md:grid-cols-5 gap-6 items-start">
      {/* Parameter Selection Form */}
      <form onSubmit={handleSave} className="md:col-span-3 bg-[#131722] border border-[#232838] rounded-xl p-6 space-y-6">
        <h3 className="font-semibold text-white text-base flex items-center gap-2 pb-3 border-b border-[#232838]">
          <Settings className="w-5 h-5 text-[#5B8CFF]" /> Pipeline Settings Configuration
        </h3>

        <div className="grid grid-cols-2 gap-4">
          {/* API Title */}
          <div className="col-span-2 space-y-1.5">
            <label htmlFor="settings-api-title" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Application Title
            </label>
            <input
              id="settings-api-title"
              name="api_title"
              type="text"
              value={apiTitle}
              onChange={(e) => setApiTitle(e.target.value)}
              className="w-full bg-[#0B0E14] border border-[#232838] focus:border-[#5B8CFF] rounded-lg px-3 py-2 text-sm text-white focus:outline-none transition-all"
            />
          </div>

          {/* Anthropic API Key */}
          <div className="space-y-1.5">
            <label htmlFor="settings-anthropic-key" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Anthropic API Key
            </label>
            <div className="relative">
              <input
                id="settings-anthropic-key"
                name="anthropic_api_key"
                type={showApiKey ? 'text' : 'password'}
                autoComplete="new-password"
                value={anthropicApiKey}
                onChange={(e) => setAnthropicApiKey(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full bg-[#0B0E14] border border-[#232838] focus:border-[#5B8CFF] rounded-lg pl-3 pr-10 py-2 text-sm text-white focus:outline-none transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(prev => !prev)}
                className="absolute right-3 top-2.5 text-[#5C6478] hover:text-[#9AA3B8] focus:outline-none cursor-pointer"
              >
                {showApiKey ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
              </button>
            </div>
          </div>

          {/* Gemini API Key */}
          <div className="space-y-1.5">
            <label htmlFor="settings-gemini-key" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Gemini API Key
            </label>
            <div className="relative">
              <input
                id="settings-gemini-key"
                name="gemini_api_key"
                type={showGeminiKey ? 'text' : 'password'}
                autoComplete="new-password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full bg-[#0B0E14] border border-[#232838] focus:border-[#5B8CFF] rounded-lg pl-3 pr-10 py-2 text-sm text-white focus:outline-none transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowGeminiKey(prev => !prev)}
                className="absolute right-3 top-2.5 text-[#5C6478] hover:text-[#9AA3B8] focus:outline-none cursor-pointer"
              >
                {showGeminiKey ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
              </button>
            </div>
          </div>

          {/* API Key Hint */}
          <p className="col-span-2 text-[11px] text-[#5C6478] -mt-2">
            Leave API keys blank to keep values from <code className="text-[#9AA3B8]">.env</code>. Keys entered here are held in memory only and are not written to <code className="text-[#9AA3B8]">config.yaml</code>.
          </p>

          {/* Chunker Strategy */}
          <div className="space-y-1.5">
            <label htmlFor="settings-chunker-strategy" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Chunker Strategy
            </label>
            <select
              id="settings-chunker-strategy"
              name="chunker_strategy"
              value={chunkerStrategy}
              onChange={(e) => setChunkerStrategy(e.target.value as any)}
              className="w-full bg-[#0B0E14] border border-[#232838] rounded-lg px-3 py-2 text-sm text-white focus:outline-none cursor-pointer"
            >
              <option value="fixed">Fixed Size</option>
              <option value="recursive">Recursive Splitter</option>
            </select>
          </div>

          {/* Top-K Selection */}
          <div className="space-y-1.5">
            <label htmlFor="settings-top-k" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Retrieval Count (Top K)
            </label>
            <input
              id="settings-top-k"
              name="top_k"
              type="number"
              min="1"
              max="20"
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value) || 5)}
              className="w-full bg-[#0B0E14] border border-[#232838] focus:border-[#5B8CFF] rounded-lg px-3 py-2 text-sm text-white focus:outline-none transition-all"
            />
          </div>

          {/* Chunk Size */}
          <div className="space-y-1.5">
            <label htmlFor="settings-chunk-size" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Chunk Size (Tokens/Words)
            </label>
            <input
              id="settings-chunk-size"
              name="chunk_size"
              type="number"
              min="32"
              max="2048"
              value={chunkSize}
              onChange={(e) => setChunkSize(parseInt(e.target.value) || 512)}
              className="w-full bg-[#0B0E14] border border-[#232838] focus:border-[#5B8CFF] rounded-lg px-3 py-2 text-sm text-white focus:outline-none transition-all"
            />
          </div>

          {/* Chunk Overlap */}
          <div className="space-y-1.5">
            <label htmlFor="settings-chunk-overlap" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Chunk Overlap (Tokens/Words)
            </label>
            <input
              id="settings-chunk-overlap"
              name="chunk_overlap"
              type="number"
              min="0"
              max="512"
              value={chunkOverlap}
              onChange={(e) => setChunkOverlap(parseInt(e.target.value) || 0)}
              className="w-full bg-[#0B0E14] border border-[#232838] focus:border-[#5B8CFF] rounded-lg px-3 py-2 text-sm text-white focus:outline-none transition-all"
            />
          </div>

          {/* Embedding Model */}
          <div className="space-y-1.5">
            <label htmlFor="settings-embedding-model" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              Embedding Model
            </label>
            <select
              id="settings-embedding-model"
              name="embedding_model"
              value={embeddingModel}
              onChange={(e) => setEmbeddingModel(e.target.value)}
              className="w-full bg-[#0B0E14] border border-[#232838] rounded-lg px-3 py-2 text-sm text-white focus:outline-none cursor-pointer"
            >
              <option value="sentence-transformers/all-MiniLM-L6-v2">all-MiniLM-L6-v2 (Local)</option>
            </select>
          </div>

          {/* LLM Model */}
          <div className="space-y-1.5">
            <label htmlFor="settings-llm-model" className="text-xs font-semibold text-[#9AA3B8] uppercase tracking-wider">
              LLM Model Choice
            </label>
            <select
              id="settings-llm-model"
              name="llm_model"
              value={llmModel}
              onChange={(e) => setLlmModel(e.target.value)}
              className="w-full bg-[#0B0E14] border border-[#232838] rounded-lg px-3 py-2 text-sm text-white focus:outline-none cursor-pointer"
            >
              <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
              <option value="claude-3-5-haiku-20241022">Claude 3.5 Haiku</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Recommended)</option>
              <option value="gemini-3.5-flash">Gemini 3.5 Flash</option>
              <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite</option>
              <option value="gemini-flash-latest">Gemini Flash (Latest)</option>
              <option value="gemini-pro-latest">Gemini Pro (Latest)</option>
              <option value="mock-local-generator">Mock Local Generator (Offline)</option>
            </select>
          </div>

          {/* Reranker Toggle */}
          <div className="col-span-2 flex items-center gap-2 py-1.5 border-t border-[#232838]/40 mt-2">
            <input
              type="checkbox"
              id="settings-reranker-toggle"
              checked={useReranker}
              onChange={(e) => setUseReranker(e.target.checked)}
              className="w-4 h-4 bg-[#0B0E14] border-[#232838] rounded text-[#5B8CFF] focus:ring-0 focus:ring-offset-0 accent-[#5B8CFF] cursor-pointer"
            />
            <label
              htmlFor="settings-reranker-toggle"
              className="text-xs font-semibold text-[#9AA3B8] cursor-pointer select-none uppercase tracking-wider"
            >
              Default Enable Lexical Reranker
            </label>
          </div>
        </div>

        {feedback && (
          <div className={`p-4 rounded-lg flex items-start gap-3 border ${
            feedback.type === 'success' 
              ? 'bg-[#3DD68C]/5 border-[#3DD68C]/20 text-[#3DD68C]' 
              : 'bg-[#F2545B]/5 border-[#F2545B]/20 text-[#F2545B]'
          }`}>
            {feedback.type === 'success' ? (
              <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <div className="text-xs leading-normal">
              <p className="font-semibold">{feedback.type === 'success' ? 'Success' : 'Error'}</p>
              <p className="opacity-90 mt-0.5">{feedback.message}</p>
              {reindexStats && (
                <p className="font-mono mt-1 text-[10px] text-white">
                  Result: Processed {reindexStats.docs} documents, generated {reindexStats.chunks} vector chunks.
                </p>
              )}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving || reindexing}
          className="w-full py-2.5 rounded-lg font-medium text-sm text-center bg-[#5B8CFF] hover:bg-[#7AA2FF] text-white active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 disabled:pointer-events-none"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Pipeline Configuration
        </button>
      </form>

      {/* Index Rebuilding Card */}
      <div className="md:col-span-2 bg-[#131722] border border-[#232838] rounded-xl p-6 space-y-6">
        <h3 className="font-semibold text-white text-base flex items-center gap-2 pb-3 border-b border-[#232838]">
          <RefreshCw className="w-5 h-5 text-[#7C5CFF]" /> Index Maintenance
        </h3>

        <p className="text-xs text-[#9AA3B8] leading-relaxed">
          If you change chunk parameters (like **Chunk Size** or **Overlap**), you must rebuild the index structure. This action processes all uploaded document files from scratch using your updated configs.
        </p>

        <div className="bg-[#1B2030]/20 border border-[#232838] rounded-xl p-4 flex gap-3 items-start border-l-4 border-l-[#7C5CFF]">
          <HelpCircle className="w-5 h-5 text-[#7C5CFF] shrink-0 mt-0.5" />
          <div className="text-[11px] text-[#9AA3B8] leading-normal">
            <strong className="text-white">Note on Reindexing</strong>: This action deletes the active FAISS index, clears chunk coordinates from the SQLite metadata table, and generates new embeddings.
          </div>
        </div>

        <button
          onClick={handleRebuildIndex}
          type="button"
          disabled={saving || reindexing}
          className="w-full py-2.5 rounded-lg font-semibold text-sm text-center border border-[#7C5CFF] hover:bg-[#7C5CFF]/10 text-[#7C5CFF] active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        >
          {reindexing ? (
            <RefreshCw className="w-4 h-4 animate-spin text-[#7C5CFF]" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Rebuild Vector Index
        </button>
      </div>
    </div>
  )
}
