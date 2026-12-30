import { useState, useRef } from 'react'
import { Upload, AlertCircle, CheckCircle } from 'lucide-react'

interface UploadPanelProps {
  onUploadSuccess: () => void
}

export default function UploadPanel({ onUploadSuccess }: UploadPanelProps) {
  const [dragActive, setDragActive] = useState<boolean>(false)
  const [uploading, setUploading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const validateAndUpload = async (file: File) => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase()
    const allowed = ['.txt', '.md', '.pdf']
    
    if (!allowed.includes(ext)) {
      setError(`Unsupported file type: ${ext}. Only .txt, .md, and .pdf are allowed.`)
      setSuccessMsg(null)
      return
    }

    setError(null)
    setSuccessMsg(null)
    setUploading(true)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('http://localhost:8000/ingest/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Upload failed')
      }

      setSuccessMsg(`Successfully uploaded and processed: ${file.name}`)
      onUploadSuccess()
      
      // Clear success message after 4s
      setTimeout(() => setSuccessMsg(null), 4000)
    } catch (err: any) {
      setError(err.message || 'Something went wrong during upload')
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndUpload(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      validateAndUpload(e.target.files[0])
    }
  }

  const onButtonClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="bg-[#131722] border border-[#232838] rounded-xl p-6 flex flex-col h-full">
      <h3 className="font-semibold text-white text-base flex items-center gap-2 mb-4">
        <Upload className="w-5 h-5 text-[#5B8CFF]" /> Ingest Document
      </h3>
      <p className="text-xs text-[#9AA3B8] mb-6">
        Upload files to build your knowledge base. Text will be automatically extracted and prepared for chunking.
      </p>

      {/* Drag & Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={`flex-1 min-h-[160px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all duration-200 ${
          dragActive
            ? 'border-[#5B8CFF] bg-[#5B8CFF]/5'
            : uploading
              ? 'border-[#232838] bg-[#1B2030]/20 pointer-events-none'
              : 'border-[#232838] hover:border-[#5B8CFF]/40 hover:bg-[#1B2030]/10'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleChange}
          accept=".txt,.md,.pdf"
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-[#5B8CFF]/30 border-t-[#5B8CFF] rounded-full animate-spin" />
            <p className="text-sm font-medium text-white">Extracting text & cleaning content...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="bg-[#1B2030] p-3 rounded-lg border border-[#232838]">
              <Upload className="w-6 h-6 text-[#9AA3B8]" />
            </div>
            <div>
              <p className="text-sm font-medium text-[#E8EAF0]">
                Drag and drop your document here, or <span className="text-[#5B8CFF] hover:underline">browse</span>
              </p>
              <p className="text-[11px] text-[#5C6478] mt-1.5">
                Supports TXT, MD, and PDF files
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Status Notifications */}
      {error && (
        <div className="mt-4 bg-[#F2545B]/5 border border-[#F2545B]/20 rounded-lg p-3.5 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#F2545B] shrink-0 mt-0.5" />
          <p className="text-xs text-[#F2545B] leading-normal">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="mt-4 bg-[#3DD68C]/5 border border-[#3DD68C]/20 rounded-lg p-3.5 flex items-start gap-2.5">
          <CheckCircle className="w-4 h-4 text-[#3DD68C] shrink-0 mt-0.5" />
          <p className="text-xs text-[#3DD68C] leading-normal">{successMsg}</p>
        </div>
      )}
    </div>
  )
}
