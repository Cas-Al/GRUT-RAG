import { useState, useEffect } from 'react'
import { Activity, Database, CheckCircle, XCircle, RefreshCw, Settings, BookOpen } from 'lucide-react'
import UploadPanel from './components/UploadPanel'
import DocumentList from './components/DocumentList'
import StatusBar from './components/StatusBar'
import RetrievalExplorer from './components/RetrievalExplorer'
import ChatContainer from './components/ChatContainer'
import SettingsPanel from './components/SettingsPanel'
import type { DocumentInfo } from './components/DocumentList'

interface HealthConfig {
  chunk_size: number
  chunk_overlap: number
  top_k: number
  embedding_model: string
  llm_model: string
}

interface HealthResponse {
  status: string
  api: string
  config: HealthConfig
  stats?: {
    total_chunks: number
    last_updated: string | null
  }
}

const BANNER_CONFIG = {
  documents: {
    tag: "Knowledge Base",
    title: "Document Database & Ingestion",
    description: "Upload and clean text, markdown, or PDF documents to partition them into structured chunks, view raw tokens, and manage local vector indices.",
    sidebarText: "Supports drag-and-drop ingestion of TXT, MD, and PDF files. Chunks are automatically embedded locally and stored in a SQLite database."
  },
  retrieval: {
    tag: "Vector Search",
    title: "Semantic Retrieval Explorer",
    description: "Query the FAISS vector index using semantic similarity, apply source document filters, and audit pre-rerank and post-rerank results.",
    sidebarText: "Adjust the top-k threshold to retrieve more contexts. Cosine similarity score and token positions are listed for each matching segment."
  },
  chat: {
    tag: "Conversational Q&A",
    title: "Context-Grounded Chat",
    description: "Engage in natural-language discussions backed strictly by the loaded knowledge base to eliminate hallucinations. Includes interactive citation references.",
    sidebarText: "Hover over citation indices (e.g., [1]) to instantly highlight and locate the corresponding chunk segment in the pipeline inspector panel."
  },
  settings: {
    tag: "Configuration",
    title: "Pipeline Parameters & Control",
    description: "Adjust chunk sizes, splitting overlap boundaries, target model endpoints, and manage API credentials without touching configuration files directly.",
    sidebarText: "Updating chunk sizes or overlap settings requires a full rebuild of the vector index to re-chunk and re-embed all ingested documents."
  }
}

function App() {
  const [healthData, setHealthData] = useState<HealthResponse | null>(null)
  const [loadingHealth, setLoadingHealth] = useState<boolean>(true)
  const [healthError, setHealthError] = useState<string | null>(null)
  
  const [documents, setDocuments] = useState<DocumentInfo[]>([])
  const [loadingDocs, setLoadingDocs] = useState<boolean>(true)
  const [retryCount, setRetryCount] = useState<number>(0)
  
  const [activeTab, setActiveTab] = useState<'documents' | 'retrieval' | 'chat' | 'settings'>('documents')

  const checkHealth = async () => {
    setLoadingHealth(true)
    setHealthError(null)
    try {
      const response = await fetch('http://localhost:8000/health')
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data: HealthResponse = await response.json()
      setHealthData(data)
    } catch (err: any) {
      setHealthError(err.message || 'Failed to connect to backend')
      setHealthData(null)
    } finally {
      setLoadingHealth(false)
    }
  }

  const fetchDocuments = async () => {
    setLoadingDocs(true)
    try {
      const response = await fetch('http://localhost:8000/ingest/documents')
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      setDocuments(data)
      // Check health stats again to sync the status bar counters after document changes
      const healthResponse = await fetch('http://localhost:8000/health')
      if (healthResponse.ok) {
        const healthData = await healthResponse.json()
        setHealthData(healthData)
      }
    } catch (err) {
      console.error('Failed to load documents:', err)
    } finally {
      setLoadingDocs(false)
    }
  }

  useEffect(() => {
    checkHealth()
    fetchDocuments()
  }, [retryCount])


  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#E8EAF0] flex flex-col font-sans selection:bg-[#5B8CFF]/30 selection:text-white">
      {/* Header / Nav */}
      <header className="border-b border-[#232838] bg-[#131722]/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-[#5B8CFF]/15 p-2 rounded-lg border border-[#5B8CFF]/30">
            <Database className="w-6 h-6 text-[#5B8CFF]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white m-0 leading-none">Grut RAG</h1>
            <p className="text-xs text-[#9AA3B8] mt-1">From-Scratch RAG Pipeline Dashboard</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
            loadingHealth 
              ? 'bg-[#1B2030] text-[#9AA3B8] border-[#232838]' 
              : healthData 
                ? 'bg-[#3DD68C]/10 text-[#3DD68C] border-[#3DD68C]/20' 
                : 'bg-[#F2545B]/10 text-[#F2545B] border-[#F2545B]/20'
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              loadingHealth 
                ? 'bg-[#9AA3B8] animate-pulse' 
                : healthData 
                  ? 'bg-[#3DD68C] animate-ping' 
                  : 'bg-[#F2545B]'
            }`} />
            {loadingHealth ? 'Checking connection...' : healthData ? 'Connected' : 'Offline'}
          </div>

          <button
            onClick={() => {
              setRetryCount(prev => prev + 1)
            }}
            disabled={loadingHealth}
            className="p-2 rounded-lg bg-[#1B2030] border border-[#232838] hover:bg-[#232838] active:scale-95 transition-all text-[#9AA3B8] disabled:opacity-50 disabled:pointer-events-none"
            title="Refresh dashboard stats"
          >
            <RefreshCw className={`w-4 h-4 ${loadingHealth ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8 flex flex-col gap-6">
        
        {/* Banner Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-[#131722] border border-[#232838] rounded-xl p-6 gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest text-[#7C5CFF] uppercase bg-[#7C5CFF]/10 px-2.5 py-1 rounded-full border border-[#7C5CFF]/20">
              {BANNER_CONFIG[activeTab].tag}
            </span>
            <h2 className="text-2xl font-extrabold text-white mt-2.5 tracking-tight">
              {BANNER_CONFIG[activeTab].title}
            </h2>
            <p className="text-[#9AA3B8] mt-1 text-xs max-w-xl">
              {BANNER_CONFIG[activeTab].description}
            </p>
          </div>
          
          <div className="bg-[#1B2030]/50 border border-[#232838] rounded-xl p-4 flex gap-3 items-start shrink-0 max-w-sm">
            <BookOpen className="w-5 h-5 text-[#5B8CFF] shrink-0 mt-0.5" />
            <div className="text-[11px] text-[#9AA3B8] leading-normal">
              {BANNER_CONFIG[activeTab].sidebarText}
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex gap-2 border-b border-[#232838] pb-px">
          <button
            onClick={() => setActiveTab('documents')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer transition-all ${
              activeTab === 'documents'
                ? 'border-[#5B8CFF] text-[#5B8CFF]'
                : 'border-transparent text-[#9AA3B8] hover:text-white'
            }`}
          >
            Manage Documents
          </button>
          <button
            onClick={() => setActiveTab('retrieval')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer transition-all ${
              activeTab === 'retrieval'
                ? 'border-[#5B8CFF] text-[#5B8CFF]'
                : 'border-transparent text-[#9AA3B8] hover:text-white'
            }`}
          >
            Retrieval Explorer
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer transition-all ${
              activeTab === 'chat'
                ? 'border-[#5B8CFF] text-[#5B8CFF]'
                : 'border-transparent text-[#9AA3B8] hover:text-white'
            }`}
          >
            Chat Q&A
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 cursor-pointer transition-all ${
              activeTab === 'settings'
                ? 'border-[#5B8CFF] text-[#5B8CFF]'
                : 'border-transparent text-[#9AA3B8] hover:text-white'
            }`}
          >
            Settings
          </button>
        </div>

        {/* Tab Content Panel */}
        <div className={activeTab === 'documents' ? '' : 'hidden'}>
          <div className="grid md:grid-cols-5 gap-6">
            <div className="md:col-span-2">
              <UploadPanel onUploadSuccess={fetchDocuments} />
            </div>
            <div className="md:col-span-3">
              <DocumentList 
                documents={documents} 
                loading={loadingDocs} 
                onDeleteSuccess={fetchDocuments} 
              />
            </div>
          </div>
        </div>
        <div className={activeTab === 'retrieval' ? '' : 'hidden'}>
          <RetrievalExplorer documents={documents} />
        </div>
        <div className={activeTab === 'chat' ? '' : 'hidden'}>
          <ChatContainer documents={documents} />
        </div>
        {activeTab === 'settings' && (
          <SettingsPanel onSettingsSaved={async () => {
            await checkHealth();
            fetchDocuments();
          }} />
        )}

        {/* Diagnostics & Logs Panel */}
        <div className="border-t border-[#232838] pt-6 mb-4">
          <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-4 flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#5C6478]" /> System Diagnostics
          </h3>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Connection Status Card */}
            <div className="bg-[#131722]/50 border border-[#232838] rounded-xl p-5 flex flex-col justify-between">
              <div>
                <h4 className="font-semibold text-white text-sm flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-[#5B8CFF]" /> Backend Connection
                </h4>
                <p className="text-[11px] text-[#9AA3B8] mb-4">
                  Connection verification to FastAPI REST endpoint.
                </p>

                {loadingHealth ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-6 bg-[#1B2030] rounded"></div>
                  </div>
                ) : healthData ? (
                  <div className="bg-[#3DD68C]/5 border border-[#3DD68C]/20 rounded-lg p-3 flex items-start gap-2.5">
                    <CheckCircle className="w-4.5 h-4.5 text-[#3DD68C] shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <h5 className="font-semibold text-[#3DD68C]">Server responding</h5>
                      <p className="text-[#9AA3B8] mt-0.5 font-mono text-[10px]">
                        API Title: {healthData.api}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#F2545B]/5 border border-[#F2545B]/20 rounded-lg p-3 flex items-start gap-2.5">
                    <XCircle className="w-4.5 h-4.5 text-[#F2545B] shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <h5 className="font-semibold text-[#F2545B]">Connection offline</h5>
                      <p className="text-[#9AA3B8] mt-0.5 text-[10px] leading-relaxed">
                        Start your uvicorn service in the backend folder.
                      </p>
                      {healthError && (
                        <p className="text-[10px] text-[#F2545B] font-mono mt-1.5 bg-[#F2545B]/10 p-1.5 rounded border border-[#F2545B]/15">
                          {healthError}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Config Card */}
            <div className="bg-[#131722]/50 border border-[#232838] rounded-xl p-5">
              <h4 className="font-semibold text-white text-sm flex items-center gap-2 mb-2">
                <Settings className="w-4 h-4 text-[#7C5CFF]" /> Pipeline Config Settings
              </h4>
              <p className="text-[11px] text-[#9AA3B8] mb-3">
                Parameters fetched from the active python runtime.
              </p>

              {loadingHealth ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-6 bg-[#1B2030] rounded"></div>
                  <div className="h-6 bg-[#1B2030] rounded"></div>
                </div>
              ) : healthData ? (
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="bg-[#1B2030]/60 p-2 rounded border border-[#232838] flex justify-between">
                    <span className="text-[#9AA3B8]">Chunk Size</span>
                    <span className="text-white font-bold">{healthData.config.chunk_size}</span>
                  </div>
                  <div className="bg-[#1B2030]/60 p-2 rounded border border-[#232838] flex justify-between">
                    <span className="text-[#9AA3B8]">Overlap</span>
                    <span className="text-white font-bold">{healthData.config.chunk_overlap}</span>
                  </div>
                  <div className="bg-[#1B2030]/60 p-2 rounded border border-[#232838] flex justify-between col-span-2">
                    <span className="text-[#9AA3B8]">Embedding Model</span>
                    <span className="text-[#5B8CFF] font-semibold truncate max-w-[280px]">
                      {healthData.config.embedding_model.split('/').pop()}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center border border-dashed border-[#232838] bg-[#1B2030]/10 rounded-lg">
                  <p className="text-xs text-[#5C6478]">Config settings unavailable (offline)</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </main>

      {/* Global Status Bar */}
      <StatusBar
        totalChunks={healthData?.stats?.total_chunks || 0}
        lastUpdated={healthData?.stats?.last_updated || null}
        embeddingModel={healthData?.config?.embedding_model || 'N/A'}
        llmModel={healthData?.config?.llm_model || 'N/A'}
        isConnected={!!healthData}
      />
    </div>
  )
}

export default App
