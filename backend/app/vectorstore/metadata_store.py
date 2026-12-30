import os
import sqlite3
from typing import List, Dict, Any
from datetime import datetime

class MetadataStore:
    def __init__(self, db_path: str = "data/metadata.db"):
        self.db_path = db_path
        # Defensive: ensure the parent directory of the DB path exists
        db_dir = os.path.dirname(self.db_path)
        if db_dir:
            os.makedirs(db_dir, exist_ok=True)
        self.create_tables()

    def get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def create_tables(self):
        conn = self.get_connection()
        try:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS chunks (
                    id TEXT PRIMARY KEY,
                    source_file TEXT,
                    chunk_index INTEGER,
                    text TEXT,
                    char_start INTEGER,
                    char_end INTEGER,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            conn.commit()
        finally:
            conn.close()

    def add_chunks(self, chunks: List[Dict[str, Any]]):
        conn = self.get_connection()
        try:
            conn.executemany("""
                INSERT OR REPLACE INTO chunks (id, source_file, chunk_index, text, char_start, char_end)
                VALUES (:id, :source_file, :chunk_index, :text, :char_start, :char_end)
            """, chunks)
            conn.commit()
        finally:
            conn.close()

    def get_chunks_for_file(self, filename: str) -> List[Dict[str, Any]]:
        conn = self.get_connection()
        try:
            cursor = conn.execute("""
                SELECT id, source_file, chunk_index, text, char_start, char_end, created_at
                FROM chunks
                WHERE source_file = ?
                ORDER BY chunk_index ASC
            """, (filename,))
            return [dict(row) for row in cursor.fetchall()]
        finally:
            conn.close()

    def delete_chunks_for_file(self, filename: str):
        conn = self.get_connection()
        try:
            conn.execute("DELETE FROM chunks WHERE source_file = ?", (filename,))
            conn.commit()
        finally:
            conn.close()

    def get_chunk_count_for_file(self, filename: str) -> int:
        conn = self.get_connection()
        try:
            cursor = conn.execute("SELECT COUNT(*) FROM chunks WHERE source_file = ?", (filename,))
            return cursor.fetchone()[0]
        finally:
            conn.close()

    def get_total_chunk_count(self) -> int:
        conn = self.get_connection()
        try:
            cursor = conn.execute("SELECT COUNT(*) FROM chunks")
            return cursor.fetchone()[0]
        finally:
            conn.close()

    def get_last_updated_time(self) -> str:
        conn = self.get_connection()
        try:
            cursor = conn.execute("SELECT MAX(created_at) FROM chunks")
            row = cursor.fetchone()
            return row[0] if row and row[0] else None
        finally:
            conn.close()

    def get_chunk_by_id(self, chunk_id: str) -> Dict[str, Any]:
        conn = self.get_connection()
        try:
            cursor = conn.execute("""
                SELECT id, source_file, chunk_index, text, char_start, char_end, created_at
                FROM chunks
                WHERE id = ?
            """, (chunk_id,))
            row = cursor.fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    def clear_all_chunks(self) -> None:
        conn = self.get_connection()
        try:
            conn.execute("DELETE FROM chunks")
            conn.commit()
        finally:
            conn.close()



