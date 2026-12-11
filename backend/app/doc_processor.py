import io
import os
import re
from typing import Dict, Tuple

import pymupdf  # PyMuPDF
from docx import Document

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}

MEDICAL_KEYWORDS = {
    "diagnosis",
    "prescription",
    "dosage",
    "medication",
    "patient",
    "symptom",
    "symptoms",
    "blood pressure",
    "hemoglobin",
    "cholesterol",
    "discharge summary",
    "clinical",
    "laboratory",
    "lab report",
    "radiology",
    "mri",
    "ct scan",
    "mg/dl",
    "tablet",
    "capsule",
    "physician",
    "allergy",
    "chronic",
    "insulin",
}


class DocumentValidationError(ValueError):
    pass


def detect_medical_sensitivity(text: str) -> bool:
    lowered = text.lower()
    matches = sum(1 for kw in MEDICAL_KEYWORDS if kw in lowered)
    return matches >= 2


def extract_text_from_file(filename: str, content: bytes) -> Tuple[str, str, Dict[str, str]]:
    if not filename:
        raise DocumentValidationError("Filename is missing.")

    _, ext = os.path.splitext(filename.lower())
    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentValidationError(
            f"Unsupported file format '{ext or 'unknown'}'. Please upload a PDF, DOCX, or TXT file."
        )

    if not content or len(content) == 0:
        raise DocumentValidationError("The uploaded file is empty.")

    if len(content) > MAX_FILE_SIZE_BYTES:
        raise DocumentValidationError(
            f"File exceeds the maximum allowed size of {MAX_FILE_SIZE_BYTES // (1024 * 1024)} MB."
        )

    metadata: Dict[str, str] = {"extension": ext.lstrip(".")}
    extracted = ""

    if ext == ".pdf":
        try:
            doc = pymupdf.open(stream=content, filetype="pdf")
            metadata["pages"] = str(len(doc))
            pages_text = []
            for page in doc:
                page_txt = page.get_text("text")
                if page_txt:
                    pages_text.append(page_txt.strip())
            doc.close()
            extracted = "\n\n".join(pages_text)
        except Exception as exc:
            raise DocumentValidationError(f"Could not read PDF file: {exc}") from exc

    elif ext == ".docx":
        try:
            docx_file = Document(io.BytesIO(content))
            paragraphs = [p.text.strip() for p in docx_file.paragraphs if p.text.strip()]
            # Also extract table text if present
            for table in docx_file.tables:
                for row in table.rows:
                    row_cells = [c.text.strip() for c in row.cells if c.text.strip()]
                    if row_cells:
                        paragraphs.append(" | ".join(row_cells))
            metadata["paragraphs"] = str(len(paragraphs))
            extracted = "\n\n".join(paragraphs)
        except Exception as exc:
            raise DocumentValidationError(f"Could not read DOCX file: {exc}") from exc

    elif ext == ".txt":
        try:
            extracted = content.decode("utf-8")
        except UnicodeDecodeError:
            extracted = content.decode("latin-1", errors="replace")

    # Normalize excessive whitespace while keeping paragraph breaks
    extracted = re.sub(r"\r\n", "\n", extracted)
    extracted = re.sub(r"\n{3,}", "\n\n", extracted).strip()

    if not extracted:
        raise DocumentValidationError(
            "No readable text could be extracted from this file. If it is a scanned image PDF, please upload a text-based PDF, DOCX, or TXT file."
        )

    return extracted, ext.lstrip("."), metadata
