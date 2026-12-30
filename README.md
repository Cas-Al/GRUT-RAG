<div align="center">

<br />
<br />

<h1>GRUT RAG</h1>

<p>
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.10+" />
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 18+" />
  <a href="https://github.com/Cas-Al/GRUT-RAG/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=for-the-badge" alt="License: MIT" /></a>
</p>

<p>A modular, transparent Retrieval-Augmented Generation (RAG) pipeline and interactive dashboard.</p>

<p>Ingest, chunk, embed, retrieve, rerank, and chat with your documents — with zero black-box frameworks.<br />Built with FastAPI, FAISS, SQLite, Sentence Transformers, and React (Vite + Tailwind CSS).</p>

<br />

<!-- Add your screenshot here -->
<!-- <img src="docs/screenshots/main-interface.png" alt="Grut RAG Dashboard" width="800" /> -->

<br />

<p>
  <a href="https://fastapi.tiangolo.com"><img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" /></a>&nbsp;
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" /></a>&nbsp;
  <a href="https://vite.dev"><img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" /></a>&nbsp;
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" /></a>&nbsp;
  <a href="https://github.com/facebookresearch/faiss"><img src="https://img.shields.io/badge/FAISS-0467DF?style=for-the-badge&logo=meta&logoColor=white" alt="FAISS" /></a>&nbsp;
  <a href="https://www.sqlite.org"><img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" /></a>
</p>

</div>

<br />

## ✨ What Is Grut RAG?

Grut RAG is a **modular, transparent RAG pipeline and web dashboard** engineered without heavy orchestration frameworks. Instead of hiding retrieval and prompting logic behind black-box abstractions, Grut RAG lets you inspect and tune every stage directly:

- **100% local indexing & embeddings** — chunking, `all-MiniLM-L6-v2` embeddings, SQLite metadata, and FAISS vectors stay on your machine
- **No hidden magic** — inspect exact character offsets, cosine similarity scores, rerank shifts, and raw LLM prompts
- **Pluggable LLM providers** — switch between Google Gemini, Anthropic Claude, or an offline extractive Mock Local Generator
- **Real-time streaming** — answers stream token-by-token over WebSockets with interactive `[1]`, `[2]` source citations
- **Live pipeline tuning** — adjust chunk strategy, chunk size, overlap, `top_k`, and hybrid reranking right from the UI

## 🎯 Why Grut RAG?

| Feature | Grut RAG | Framework-Heavy RAG | Hosted RAG APIs |
|---------|----------|---------------------|-----------------|
| **Transparency** | ✅ Every score, offset & prompt visible | ⚠️ Abstracted away | ❌ Black box |
| **Local Storage & Embeddings** | ✅ FAISS + SQLite + MiniLM | ⚠️ Depends on setup | ❌ Cloud-locked |
| **Provider Choice** | ✅ Gemini, Claude, or Offline Mock | ✅ Varies | ❌ Locked to one |
| **Offline Mode** | ✅ Built-in extractive generator | ❌ Extra setup | ❌ Requires internet |
| **Hybrid Reranking** | ✅ Inspectable vector + lexical scoring | ⚠️ Plugin-dependent | ⚠️ Often opaque |
| **Interactive Inspector** | ✅ Built-in chunk & prompt viewer | ❌ Requires extra tools | ⚠️ Limited |

## 🎬 Features

<!--
Uncomment and add screenshots once available:

### Dashboard Preview

<div align="center">
  <img src="docs/screenshots/chat-qa.png" alt="Chat Q&A with Pipeline Inspector" width="800" />
  <p><em>Streaming Chat Q&A with clickable source citations and side-by-side Pipeline Inspector</em></p>
</div>

<div align="center">
  <img src="docs/screenshots/retrieval-explorer.png" alt="Retrieval Explorer" width="800" />
  <p><em>Semantic search explorer with Top-K tuning and lexical reranking shifts</em></p>
</div>
-->

### Core Pipeline
- **Document Ingestion** — Parses `.txt`, `.md`, and `.pdf` (`pypdf`) with whitespace normalization and validation (`HTTP 422` rollback on empty/unreadable files)
- **Pluggable Chunking** — Switch between **Fixed-Size** (word-based sliding window) and **Recursive** (hierarchical delimiter split) chunkers with exact `[char_start, char_end]` offset tracking
- **Local Vector Indexing** — Generates 384-d embeddings with `sentence-transformers/all-MiniLM-L6-v2` and stores them in a local **FAISS** CPU index (`backend/data/index/faiss.index`) alongside **SQLite** metadata (`backend/data/metadata.db`)
- **Lexical Hybrid Reranking** — Combines FAISS similarity with query keyword overlap (stop words removed):
  ```text
  combined_score = 0.5 * vector_score + 0.5 * lexical_overlap
  ```
- **Multi-Provider Generation** — Supports **Google Gemini** (`google-genai`), **Anthropic Claude**, and an offline **Mock Local Generator** (auto-fallback when no API key is configured for the selected cloud model)
- **Real-Time Streaming & Grounding** — Streams responses over WebSocket (`WS /query/stream`) or synchronously (`POST /query/ask`), instructing the model to answer strictly from retrieved context

### Dashboard Tabs
| Tab | Description |
|-----|-------------|
| **Manage Documents** | Drag-and-drop upload for `.txt`, `.md`, and `.pdf` files, inspect chunk spans/offsets, and cascade-delete files along with their SQLite rows and FAISS vectors |
| **Retrieval Explorer** | Run pure semantic searches without calling an LLM; adjust `Top K` (`1–20`), filter by source file, and toggle lexical reranking to see rank shifts |
| **Chat Q&A** | Ask questions with live token streaming, clickable superscript citations (`[1]`, `[2]`), and a side-by-side **Pipeline Inspector** showing retrieved chunks and the exact `system_prompt` / `user_prompt` sent to the LLM |
| **Settings** | Configure application title, chunker strategy, chunk size/overlap, `Top K`, default reranker toggle, LLM model, and trigger a full **Rebuild Vector Index** |

### Supported LLM Models
| Provider | Models |
|----------|--------|
| **Google Gemini** *(default)* | `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.1-flash-lite`, `gemini-flash-latest`, `gemini-pro-latest` |
| **Anthropic Claude** | `claude-3-5-sonnet-20241022`, `claude-3-5-haiku-20241022` |
| **Offline Fallback** | `mock-local-generator` (no API key required) |

### Security & Secret Handling
- API keys are loaded from `.env` (git-ignored) via Pydantic Settings
- `GET /admin/settings` never exposes stored API keys in responses
- `POST /admin/settings` writes only non-secret pipeline config to `backend/config.yaml`; any API key entered in the UI is held **in memory only** for the active session

## 🚀 Getting Started

### Prerequisites

- **Python** `3.10+`
- **Node.js** `18+` (with `npm`)
- **Optional:** A `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` (without one, the backend automatically falls back to `mock-local-generator`)

### Installation

#### 1. Clone the repository

```bash
git clone https://github.com/Cas-Al/GRUT-RAG.git
cd GRUT-RAG
```

#### 2. Configure environment variables

```bash
cp .env.example backend/.env
```

Edit `backend/.env` and add whichever API key(s) you want to use:

```env
GEMINI_API_KEY=your_gemini_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

#### 3. Set up the Backend

```bash
cd backend
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

#### 4. Set up the Frontend

In a new terminal:

```bash
cd frontend
npm install
```

### Running the App

Open **two terminals** from the project root:

**Terminal 1 — Backend (FastAPI)**

```bash
cd backend
# Windows: .\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
uvicorn app.main:app --reload --port 8000
```

- API Base URL: `http://127.0.0.1:8000`
- Health Check: `http://127.0.0.1:8000/health`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

**Terminal 2 — Frontend (React + Vite)**

```bash
cd frontend
npm run dev
```

- Dashboard URL: `http://localhost:5173`

> **Tip:** Press `Ctrl+C` in either terminal to stop the server. After changing **Chunker Strategy**, **Chunk Size**, or **Chunk Overlap** in Settings, click **Rebuild Vector Index** so existing documents are re-chunked and re-embedded.

## 📁 Project Structure

```text
.
├── .env.example                        # Sample environment variables
├── backend/
│   ├── app/
│   │   ├── api/                        # FastAPI routers
│   │   │   ├── routes_admin.py         # Settings persistence & full reindex
│   │   │   ├── routes_ingest.py        # Upload, list, chunk inspect & cascade delete
│   │   │   └── routes_query.py         # Retrieve, ask & WebSocket streaming
│   │   ├── chunking/                   # Fixed-size & recursive chunking strategies
│   │   ├── embeddings/                 # Local SentenceTransformers provider
│   │   ├── generation/                 # Gemini, Anthropic, Mock providers & prompt builder
│   │   ├── ingestion/                  # File loaders (.txt, .md, .pdf) & text cleaner
│   │   ├── retrieval/                  # FAISS retriever & lexical hybrid reranker
│   │   ├── vectorstore/                # FAISS index & SQLite metadata store
│   │   ├── config.py                   # Pydantic settings + config.yaml loader
│   │   ├── main.py                     # FastAPI app bootstrap & /health endpoint
│   │   └── pipeline.py                 # Pipeline coordination helpers
│   ├── data/                           # Local runtime data (git-ignored)
│   │   ├── index/                      # faiss.index & ids.json
│   │   ├── uploads/                    # Uploaded source documents
│   │   └── metadata.db                 # SQLite chunk metadata database
│   ├── tests/                          # Pytest unit & integration suite (21 tests)
│   ├── config.yaml                     # Active non-secret pipeline configuration
│   └── requirements.txt                # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatContainer.tsx       # Chat & Inspector layout coordinator
│   │   │   ├── ChatWindow.tsx          # Streaming Q&A UI & inline controls
│   │   │   ├── DocumentList.tsx        # Uploaded documents & chunk offset viewer
│   │   │   ├── InspectorPanel.tsx      # Retrieved chunks & raw prompt log inspector
│   │   │   ├── RetrievalExplorer.tsx   # Standalone semantic search & rerank tester
│   │   │   ├── SettingsPanel.tsx       # Live config editor & index rebuild UI
│   │   │   ├── StatusBar.tsx           # Persistent backend & model status bar
│   │   │   └── UploadPanel.tsx         # Drag-and-drop file uploader
│   │   ├── App.tsx                     # Tab navigation shell
│   │   └── main.tsx                    # React entry point
│   ├── package.json                    # Frontend dependencies & scripts
│   └── vite.config.ts                  # Vite configuration
└── README.md
```

## 🔌 API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | `GET` | Health status, active pipeline config, total chunks, and last indexed timestamp |
| `/ingest/upload` | `POST` | Upload, clean, chunk, embed, and index a `.txt`, `.md`, or `.pdf` file |
| `/ingest/documents` | `GET` | List uploaded documents with content previews and chunk counts |
| `/ingest/documents/{filename}/chunks` | `GET` | Return all stored chunks and character offsets for a document |
| `/ingest/documents/{filename}` | `DELETE` | Cascade-delete a document, its SQLite chunks, and its FAISS vectors |
| `/query/retrieve` | `POST` | Semantic retrieval with optional `source_file` filter and `use_reranker` toggle |
| `/query/ask` | `POST` | Synchronous RAG query returning `answer`, `chunks`, `system_prompt`, and `user_prompt` |
| `/query/stream` | `WS` | Streaming RAG query emitting `metadata` → `prompt` → `token`s → `done` (or `error`) |
| `/admin/settings` | `GET` / `POST` | Read or update non-secret settings in `config.yaml` and hot-reload providers |
| `/admin/reindex` | `POST` | Wipe and rebuild SQLite + FAISS from all files in `backend/data/uploads/` |

## 🧪 Running Tests

Run the test suite from `backend/` using the backend virtual environment:

```bash
cd backend
# Windows: .\venv\Scripts\python.exe -m pytest -v
pytest -v
```

Coverage spans **21 tests** across admin settings/reindex, chunking, local embeddings, generation & provider routing, health checks, document ingestion, hybrid reranking, and retrieval.

## 🛠 Scripts & Commands

| Context | Command | Description |
|---------|---------|-------------|
| Backend | `uvicorn app.main:app --reload --port 8000` | Start FastAPI dev server with auto-reload |
| Backend | `pytest -v` | Run all 21 backend tests |
| Frontend | `npm run dev` | Start Vite development server |
| Frontend | `npm run build` | Type-check and build production bundle |
| Frontend | `npm run lint` | Run `oxlint` linter |
| Frontend | `npm run preview` | Preview the production build locally |

## ⚙️ Configuration

Pipeline defaults live in `backend/config.yaml` (no secrets are stored here):

```yaml
api_title: Grut RAG API
pipeline:
  chunk_overlap: 50
  chunk_size: 512
  chunker_strategy: fixed
  embedding_model: sentence-transformers/all-MiniLM-L6-v2
  llm_model: gemini-3.5-flash-lite
  top_k: 5
  use_reranker: false
```

| Field | Options / Notes |
|-------|-----------------|
| `chunker_strategy` | `fixed` (word sliding window) or `recursive` (hierarchical split) |
| `chunk_size` | `32–2048` (words/tokens; scaled for character splitting in recursive mode) |
| `chunk_overlap` | `0–512` overlapping units between adjacent chunks |
| `top_k` | `1–20` chunks retrieved per query |
| `use_reranker` | `true` / `false` default for lexical hybrid reranking |
| `llm_model` | Any supported Gemini, Anthropic, or `mock-local-generator` ID |

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Run backend tests (`pytest -v`) and frontend build (`npm run build`)
4. Commit your changes (`git commit -m "Add amazing feature"`)
5. Push to the branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

### What does this mean?

- ✅ **Commercial use** — Use it in commercial projects
- ✅ **Modification** — Modify and adapt the code
- ✅ **Distribution** — Share and distribute
- ✅ **Private use** — Use privately without restrictions
- ℹ️ **Attribution required** — Keep the copyright notice
