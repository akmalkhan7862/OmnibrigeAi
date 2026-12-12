import base64
import io
import os
import re
from typing import Dict, Tuple

import pymupdf  # PyMuPDF
from docx import Document

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"} | IMAGE_EXTENSIONS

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


def _ocr_image_bytes(image_bytes: bytes, mime_type: str = "image/png") -> str:
    """Extract text from image bytes using pytesseract or Azure OpenAI Vision."""
    try:
        import pytesseract
        from PIL import Image

        img = Image.open(io.BytesIO(image_bytes))
        text = pytesseract.image_to_string(img)
        if text and text.strip():
            return text.strip()
    except Exception:
        pass

    # Fallback to Azure OpenAI Vision if configured
    try:
        from .ai_service import ai_service

        if ai_service.is_configured and ai_service.client is not None:
            b64 = base64.b64encode(image_bytes).decode("ascii")
            resp = ai_service.client.chat.completions.create(
                model=ai_service.deployment,
                temperature=0.0,
                messages=[
                    {
                        "role": "system",
                        "content": "Extract all readable text from this image accurately. Return only the extracted text.",
                    },
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:{mime_type};base64,{b64}"},
                            }
                        ],
                    },
                ],
            )
            content = (resp.choices[0].message.content or "").strip()
            if content:
                return content
    except Exception:
        pass

    return ""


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
            ocr_used = False
            for page in doc:
                page_txt = (page.get_text("text") or "").strip()
                if len(page_txt) < 20:
                    pix = page.get_pixmap(dpi=200)
                    ocr_txt = _ocr_image_bytes(pix.tobytes("png"), "image/png")
                    if ocr_txt:
                        page_txt = ocr_txt
                        ocr_used = True
                if page_txt:
                    pages_text.append(page_txt)
            doc.close()
            if ocr_used:
                metadata["ocr_used"] = "true"
            extracted = "\n\n".join(pages_text)
        except Exception as exc:
            raise DocumentValidationError(f"Could not read PDF file: {exc}") from exc

    elif ext in IMAGE_EXTENSIONS:
        mime_map = {
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".webp": "image/webp",
        }
        extracted = _ocr_image_bytes(content, mime_map.get(ext, "image/png"))
        if extracted:
            metadata["ocr_used"] = "true"
        else:
            raise DocumentValidationError(
                "Could not extract text from this image. Install Tesseract OCR (and pytesseract/Pillow) or configure Azure OpenAI Vision in .env."
            )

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
