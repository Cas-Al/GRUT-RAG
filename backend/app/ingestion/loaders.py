import os
from pypdf import PdfReader

class DocumentLoader:
    @staticmethod
    def load_txt(file_path: str) -> str:
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            return f.read()

    @staticmethod
    def load_pdf(file_path: str) -> str:
        reader = PdfReader(file_path)
        pages_text = []
        for i, page in enumerate(reader.pages):
            text = page.extract_text() or ""
            pages_text.append(text)
        return "\n--- PAGE BREAK ---\n".join(pages_text)

    @classmethod
    def load(cls, file_path: str) -> str:
        ext = os.path.splitext(file_path)[1].lower()
        if ext in (".txt", ".md"):
            return cls.load_txt(file_path)
        elif ext == ".pdf":
            return cls.load_pdf(file_path)
        else:
            raise ValueError(f"Unsupported file extension: {ext}")
