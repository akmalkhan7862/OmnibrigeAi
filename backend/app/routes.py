import io
import re
from typing import Any, Dict, List, Optional

from docx import Document as DocxDocument
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field

from .ai_service import ai_service
from .database import (
    delete_history_entry,
    get_document_by_id,
    get_history_entry,
    get_preferences,
    get_recent_documents,
    get_stats,
    list_history,
    save_document_record,
    save_history_entry,
    update_preferences,
)
from .doc_processor import (
    DocumentValidationError,
    detect_medical_sensitivity,
    extract_text_from_file,
)

router = APIRouter(prefix="/api")

SAMPLE_DOCUMENTS = {
    "medical": {
        "filename": "patient_discharge_summary.txt",
        "text": (
            "DISCHARGE SUMMARY & MEDICATION INSTRUCTIONS\n\n"
            "Patient Name: Sample Patient | Diagnosis: Mild Hypertension and Type 2 Diabetes.\n"
            "Clinical Summary: The patient was admitted with elevated blood pressure (150/95 mmHg) and "
            "hyperglycemia. Symptoms improved following initial stabilization.\n\n"
            "Medication Instructions:\n"
            "1. Take Metformin 500 mg tablet orally twice daily with morning and evening meals.\n"
            "2. Take Amlodipine 5 mg capsule once daily in the morning.\n"
            "3. Monitor blood pressure every morning and record values in a logbook.\n\n"
            "Important Warnings: Do not skip meals after taking medication. Contact your physician immediately "
            "if you experience dizziness, blurred vision, or blood pressure above 160/100 mmHg. "
            "Schedule a follow-up laboratory blood test within 14 days."
        ),
    },
    "student": {
        "filename": "machine_learning_lecture_notes.txt",
        "text": (
            "LECTURE 4: SUPERVISED LEARNING AND MODEL EVALUATION\n\n"
            "Supervised learning is a methodology where an algorithm learns a mapping from input features "
            "to labeled target outputs using historical training data. Common tasks include classification "
            "and regression.\n\n"
            "Overfitting occurs when a model memorizes noise in the training dataset rather than learning "
            "generalizable patterns, which consequently degrades performance on unseen test data. To mitigate "
            "overfitting, practitioners utilize cross-validation, regularization techniques, and early stopping.\n\n"
            "Action Items for Students:\n"
            "1. Complete Lab Assignment 2 using scikit-learn and submit before Friday at 5:00 PM.\n"
            "2. Review the confusion matrix, precision, and recall formulas prior to next week's quiz.\n"
            "3. Prepare a 3-minute summary of your dataset selection for Monday's seminar."
        ),
    },
    "workplace": {
        "filename": "remote_work_policy_update.txt",
        "text": (
            "QUARTERLY WORKPLACE & ACCESSIBILITY POLICY UPDATE\n\n"
            "Pursuant to our annual operational review, the organization is implementing a hybrid collaboration "
            "framework effective next month. All teams must schedule core synchronous meetings between 10:00 AM "
            "and 3:00 PM to accommodate flexible schedules and caregiving responsibilities.\n\n"
            "Accessibility Commitment: All internal project reports and presentation decks must include "
            "concise executive summaries and plain-language action items. Employees requiring assistive "
            "reading tools or screen-reader accommodations should contact HR Support.\n\n"
            "Next Steps:\n"
            "1. Team leads must review and confirm team core hours by Wednesday.\n"
            "2. Update shared documentation templates to include an Accessibility Checklist.\n"
            "3. Attend the 20-minute orientation session on Thursday at 11:00 AM."
        ),
    },
}


class TextRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=100000)
    document_id: Optional[int] = None
    filename: str = "Untitled Document"


class SimplifyRequest(TextRequest):
    level: str = "simple"


class TranslateRequest(TextRequest):
    target_language: str = "Tamil"


class FlashcardsRequest(TextRequest):
    topic: str = ""
    count: int = Field(10, ge=3, le=20)


class AskRequest(TextRequest):
    question: str = Field(..., min_length=1, max_length=2000)


class PreferencesRequest(BaseModel):
    dyslexia_font: bool = False
    font_size: int = Field(16, ge=12, le=28)
    line_spacing: float = Field(1.6, ge=1.2, le=2.4)
    high_contrast: bool = False
    comfortable_mode: bool = False


class ExportSection(BaseModel):
    heading: Optional[str] = None
    body: Any


class ExportDocxRequest(BaseModel):
    title: str = "OmniBridge AI Export"
    filename: str = "omnibridge_export.docx"
    sections: List[ExportSection] = Field(default_factory=list)


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=20000)
    voice: str = "en-US-AriaNeural"
    rate: float = Field(1.0, ge=0.5, le=2.0)
    filename: str = "omnibridge_narration"


@router.get("/health")
def health_check() -> Dict[str, Any]:
    return {"status": "ok", **ai_service.get_status()}


@router.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    store_content: bool = Form(False),
) -> Dict[str, Any]:
    try:
        raw_bytes = await file.read()
        extracted_text, file_type, metadata = extract_text_from_file(
            file.filename or "", raw_bytes
        )
    except DocumentValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    words = extracted_text.split()
    is_medical = detect_medical_sensitivity(extracted_text)

    doc_id = save_document_record(
        filename=file.filename or "document",
        file_size=len(raw_bytes),
        file_type=file_type,
        word_count=len(words),
        char_count=len(extracted_text),
        is_medical_sensitive=is_medical,
        store_content=store_content,
        extracted_text=extracted_text,
        metadata=metadata,
    )

    return {
        "document_id": doc_id,
        "filename": file.filename,
        "file_size": len(raw_bytes),
        "file_type": file_type,
        "word_count": len(words),
        "char_count": len(extracted_text),
        "is_medical_sensitive": is_medical,
        "ocr_used": metadata.get("ocr_used") == "true",
        "store_content": store_content,
        "extracted_text": extracted_text,
        "metadata": metadata,
    }


@router.post("/documents/sample/{sample_key}")
def load_sample_document(sample_key: str, store_content: bool = True) -> Dict[str, Any]:
    sample = SAMPLE_DOCUMENTS.get(sample_key)
    if not sample:
        raise HTTPException(status_code=404, detail="Sample document not found.")

    text = sample["text"]
    words = text.split()
    is_medical = detect_medical_sensitivity(text)
    doc_id = save_document_record(
        filename=sample["filename"],
        file_size=len(text.encode("utf-8")),
        file_type="txt",
        word_count=len(words),
        char_count=len(text),
        is_medical_sensitive=is_medical,
        store_content=store_content,
        extracted_text=text,
        metadata={"source": "sample"},
    )
    return {
        "document_id": doc_id,
        "filename": sample["filename"],
        "file_size": len(text.encode("utf-8")),
        "file_type": "txt",
        "word_count": len(words),
        "char_count": len(text),
        "is_medical_sensitive": is_medical,
        "ocr_used": False,
        "store_content": store_content,
        "extracted_text": text,
    }


@router.get("/documents/recent")
def recent_documents() -> Dict[str, Any]:
    return {"documents": get_recent_documents()}


@router.get("/documents/{doc_id}")
def get_document(doc_id: int) -> Dict[str, Any]:
    doc = get_document_by_id(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return doc


@router.post("/ai/simplify")
def api_simplify(req: SimplifyRequest) -> Dict[str, Any]:
    result = ai_service.simplify(req.text, req.level)
    history_id = save_history_entry(
        req.document_id,
        req.filename,
        "simplify",
        result["mode_used"],
        {"level": req.level},
        result,
    )
    return {**result, "history_id": history_id}


@router.post("/ai/summarize")
def api_summarize(req: TextRequest) -> Dict[str, Any]:
    result = ai_service.summarize(req.text)
    history_id = save_history_entry(
        req.document_id,
        req.filename,
        "summary",
        result["mode_used"],
        {},
        result,
    )
    return {**result, "history_id": history_id}


@router.post("/ai/translate")
def api_translate(req: TranslateRequest) -> Dict[str, Any]:
    result = ai_service.translate(req.text, req.target_language)
    history_id = save_history_entry(
        req.document_id,
        req.filename,
        "translate",
        result["mode_used"],
        {"target_language": req.target_language},
        result,
    )
    return {**result, "history_id": history_id}


@router.post("/ai/study")
def api_study(req: TextRequest) -> Dict[str, Any]:
    result = ai_service.study_mode(req.text)
    history_id = save_history_entry(
        req.document_id,
        req.filename,
        "study",
        result["mode_used"],
        {},
        result,
    )
    return {**result, "history_id": history_id}


@router.post("/ai/flashcards")
def api_flashcards(req: FlashcardsRequest) -> Dict[str, Any]:
    result = ai_service.generate_flashcards(req.text, req.topic, req.count)
    history_id = save_history_entry(
        req.document_id,
        req.filename,
        "flashcards",
        result["mode_used"],
        {"topic": req.topic, "count": req.count},
        result,
    )
    return {**result, "history_id": history_id}


@router.post("/ai/actions")
def api_actions(req: TextRequest) -> Dict[str, Any]:
    result = ai_service.extract_actions(req.text)
    history_id = save_history_entry(
        req.document_id,
        req.filename,
        "actions",
        result["mode_used"],
        {},
        result,
    )
    return {**result, "history_id": history_id}


@router.post("/ai/ask")
def api_ask(req: AskRequest) -> Dict[str, Any]:
    result = ai_service.ask_question(req.text, req.question)
    history_id = save_history_entry(
        req.document_id,
        req.filename,
        "qa",
        result["mode_used"],
        {"question": req.question},
        result,
    )
    return {**result, "history_id": history_id}


@router.get("/history")
def api_list_history() -> Dict[str, Any]:
    return {"items": list_history()}


@router.get("/history/{history_id}")
def api_get_history(history_id: int) -> Dict[str, Any]:
    entry = get_history_entry(history_id)
    if not entry:
        raise HTTPException(status_code=404, detail="History entry not found.")
    return entry


@router.delete("/history/{history_id}")
def api_delete_history(history_id: int) -> Dict[str, Any]:
    deleted = delete_history_entry(history_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="History entry not found.")
    return {"deleted": True, "id": history_id}


@router.get("/stats")
def api_stats() -> Dict[str, Any]:
    return get_stats()


@router.get("/preferences")
def api_get_preferences() -> Dict[str, Any]:
    return get_preferences()


@router.put("/preferences")
def api_update_preferences(req: PreferencesRequest) -> Dict[str, Any]:
    return update_preferences(req.model_dump())


@router.post("/export/docx")
def api_export_docx(req: ExportDocxRequest) -> Response:
    doc = DocxDocument()
    doc.add_heading(req.title or "OmniBridge AI Export", level=1)

    for section in req.sections:
        if section.heading:
            doc.add_heading(section.heading, level=2)
        body = section.body
        if isinstance(body, list):
            for item in body:
                text = str(item).strip()
                if text:
                    doc.add_paragraph(text, style="List Bullet")
        else:
            for para in str(body or "").split("\n\n"):
                cleaned = para.strip()
                if cleaned:
                    doc.add_paragraph(cleaned)

    buf = io.BytesIO()
    doc.save(buf)
    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", req.filename or "omnibridge_export.docx")
    if not safe_name.lower().endswith(".docx"):
        safe_name += ".docx"

    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


@router.post("/ai/tts")
async def api_tts_audio(req: TtsRequest) -> Response:
    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", req.filename or "omnibridge_narration")
    text_chunk = req.text[:10000].strip()

    try:
        import edge_tts

        pct = int(round((req.rate - 1.0) * 100))
        rate_str = f"{pct:+d}%"
        communicate = edge_tts.Communicate(text_chunk, voice=req.voice, rate=rate_str)
        audio_chunks = []
        async for chunk in communicate.stream():
            if chunk.get("type") == "audio":
                audio_chunks.append(chunk["data"])
        audio_bytes = b"".join(audio_chunks)
        if audio_bytes:
            return Response(
                content=audio_bytes,
                media_type="audio/mpeg",
                headers={"Content-Disposition": f'attachment; filename="{safe_name}.mp3"'},
            )
    except ImportError:
        raise HTTPException(
            status_code=501,
            detail="MP3 export requires 'edge-tts'. Install it with: pip install edge-tts",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not generate MP3 audio: {exc}",
        ) from exc

    raise HTTPException(status_code=502, detail="No audio data generated.")
