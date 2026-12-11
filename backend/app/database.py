import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "omnibridge.db")


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                file_type TEXT NOT NULL,
                word_count INTEGER NOT NULL,
                char_count INTEGER NOT NULL,
                is_medical_sensitive INTEGER NOT NULL DEFAULT 0,
                store_content INTEGER NOT NULL DEFAULT 0,
                extracted_text TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS document_metadata (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                document_id INTEGER NOT NULL,
                meta_key TEXT NOT NULL,
                meta_value TEXT NOT NULL,
                FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS processing_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                document_id INTEGER,
                filename TEXT NOT NULL,
                action_type TEXT NOT NULL,
                mode_used TEXT NOT NULL,
                input_params TEXT NOT NULL,
                result_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE SET NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS user_preferences (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                dyslexia_font INTEGER NOT NULL DEFAULT 0,
                font_size INTEGER NOT NULL DEFAULT 16,
                line_spacing REAL NOT NULL DEFAULT 1.6,
                high_contrast INTEGER NOT NULL DEFAULT 0,
                comfortable_mode INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO user_preferences
            (id, dyslexia_font, font_size, line_spacing, high_contrast, comfortable_mode, updated_at)
            VALUES (1, 0, 16, 1.6, 0, 0, ?)
            """,
            (datetime.now(timezone.utc).isoformat(),),
        )


def save_document_record(
    filename: str,
    file_size: int,
    file_type: str,
    word_count: int,
    char_count: int,
    is_medical_sensitive: bool,
    store_content: bool,
    extracted_text: Optional[str],
    metadata: Optional[Dict[str, str]] = None,
) -> int:
    now = datetime.now(timezone.utc).isoformat()
    stored_text = extracted_text if store_content else None
    with get_db() as conn:
        cursor = conn.execute(
            """
            INSERT INTO documents (
                filename, file_size, file_type, word_count, char_count,
                is_medical_sensitive, store_content, extracted_text, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                filename,
                file_size,
                file_type,
                word_count,
                char_count,
                1 if is_medical_sensitive else 0,
                1 if store_content else 0,
                stored_text,
                now,
            ),
        )
        doc_id = cursor.lastrowid
        if metadata:
            for k, v in metadata.items():
                conn.execute(
                    "INSERT INTO document_metadata (document_id, meta_key, meta_value) VALUES (?, ?, ?)",
                    (doc_id, str(k), str(v)),
                )
        return int(doc_id)


def get_document_by_id(doc_id: int) -> Optional[Dict[str, Any]]:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM documents WHERE id = ?", (doc_id,)).fetchone()
        return dict(row) if row else None


def save_history_entry(
    document_id: Optional[int],
    filename: str,
    action_type: str,
    mode_used: str,
    input_params: Dict[str, Any],
    result: Dict[str, Any],
) -> int:
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        cursor = conn.execute(
            """
            INSERT INTO processing_history (
                document_id, filename, action_type, mode_used, input_params, result_json, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                document_id,
                filename,
                action_type,
                mode_used,
                json.dumps(input_params),
                json.dumps(result),
                now,
            ),
        )
        return int(cursor.lastrowid)


def list_history(limit: int = 50) -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT h.id, h.document_id, h.filename, h.action_type, h.mode_used,
                   h.input_params, h.result_json, h.created_at,
                   d.file_size, d.file_type, d.word_count, d.is_medical_sensitive,
                   d.store_content, d.extracted_text
            FROM processing_history h
            LEFT JOIN documents d ON h.document_id = d.id
            ORDER BY h.id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        results = []
        for r in rows:
            item = dict(r)
            item["input_params"] = json.loads(item["input_params"])
            item["result"] = json.loads(item["result_json"])
            del item["result_json"]
            results.append(item)
        return results


def get_history_entry(history_id: int) -> Optional[Dict[str, Any]]:
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT h.*, d.extracted_text, d.is_medical_sensitive, d.word_count, d.file_size, d.file_type
            FROM processing_history h
            LEFT JOIN documents d ON h.document_id = d.id
            WHERE h.id = ?
            """,
            (history_id,),
        ).fetchone()
        if not row:
            return None
        item = dict(row)
        item["input_params"] = json.loads(item["input_params"])
        item["result"] = json.loads(item["result_json"])
        del item["result_json"]
        return item


def delete_history_entry(history_id: int) -> bool:
    with get_db() as conn:
        cursor = conn.execute("DELETE FROM processing_history WHERE id = ?", (history_id,))
        return cursor.rowcount > 0


def get_recent_documents(limit: int = 8) -> List[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, filename, file_size, file_type, word_count, char_count,
                   is_medical_sensitive, store_content, created_at
            FROM documents
            ORDER BY id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        return [dict(r) for r in rows]


def get_stats() -> Dict[str, Any]:
    with get_db() as conn:
        doc_row = conn.execute(
            "SELECT COUNT(*) as total_docs, COALESCE(SUM(word_count), 0) as total_words FROM documents"
        ).fetchone()
        hist_row = conn.execute(
            "SELECT COUNT(*) as total_actions FROM processing_history"
        ).fetchone()
        breakdown_rows = conn.execute(
            "SELECT action_type, COUNT(*) as count FROM processing_history GROUP BY action_type"
        ).fetchall()
        return {
            "total_documents": doc_row["total_docs"],
            "total_words_processed": doc_row["total_words"],
            "total_actions": hist_row["total_actions"],
            "action_breakdown": {r["action_type"]: r["count"] for r in breakdown_rows},
        }


def get_preferences() -> Dict[str, Any]:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM user_preferences WHERE id = 1").fetchone()
        if not row:
            return {
                "dyslexia_font": False,
                "font_size": 16,
                "line_spacing": 1.6,
                "high_contrast": False,
                "comfortable_mode": False,
            }
        d = dict(row)
        return {
            "dyslexia_font": bool(d["dyslexia_font"]),
            "font_size": int(d["font_size"]),
            "line_spacing": float(d["line_spacing"]),
            "high_contrast": bool(d["high_contrast"]),
            "comfortable_mode": bool(d["comfortable_mode"]),
        }


def update_preferences(prefs: Dict[str, Any]) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with get_db() as conn:
        conn.execute(
            """
            UPDATE user_preferences
            SET dyslexia_font = ?,
                font_size = ?,
                line_spacing = ?,
                high_contrast = ?,
                comfortable_mode = ?,
                updated_at = ?
            WHERE id = 1
            """,
            (
                1 if prefs.get("dyslexia_font") else 0,
                int(prefs.get("font_size", 16)),
                float(prefs.get("line_spacing", 1.6)),
                1 if prefs.get("high_contrast") else 0,
                1 if prefs.get("comfortable_mode") else 0,
                now,
            ),
        )
    return get_preferences()
