import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner } from './CommonUI';

const ALLOWED_EXTS = ['.pdf', '.docx', '.txt', '.png', '.jpg', '.jpeg', '.webp'];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentUploader({ activeDoc, onDocumentLoaded, onClearDocument }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [storeContent, setStoreContent] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [pasteMode, setPasteMode] = useState(false);
  const [pastedText, setPastedText] = useState('');

  const validateAndUpload = async (file) => {
    setError('');
    setSuccessMsg('');
    if (!file) return;

    const lower = file.name.toLowerCase();
    const validExt = ALLOWED_EXTS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      setError('Unsupported file type. Please select a PDF, DOCX, TXT, PNG, JPG, or WEBP file.');
      return;
    }
    if (file.size === 0) {
      setError('The selected file is empty.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('File size exceeds the 10 MB limit.');
      return;
    }

    setUploading(true);
    try {
      const data = await api.uploadDocument(file, storeContent);
      onDocumentLoaded(data);
      setSuccessMsg(
        `Extracted ${data.word_count} words from "${data.filename}" (${formatBytes(data.file_size)})${data.ocr_used ? ' via OCR' : ''}.`
      );
    } catch (err) {
      setError(err.message || 'Failed to process document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndUpload(file);
  };

  const handleSample = async (key) => {
    setError('');
    setSuccessMsg('');
    setUploading(true);
    try {
      const data = await api.loadSample(key);
      onDocumentLoaded(data);
      setSuccessMsg(`Loaded sample document "${data.filename}" (${data.word_count} words).`);
    } catch (err) {
      setError(err.message || 'Could not load sample.');
    } finally {
      setUploading(false);
    }
  };

  const handleUsePastedText = () => {
    setError('');
    const trimmed = pastedText.trim();
    if (!trimmed) {
      setError('Please enter or paste some text first.');
      return;
    }
    const words = trimmed.split(/\s+/).length;
    onDocumentLoaded({
      document_id: null,
      filename: 'Pasted Text Note',
      file_size: new Blob([trimmed]).size,
      file_type: 'txt',
      word_count: words,
      char_count: trimmed.length,
      is_medical_sensitive: /diagnosis|prescription|dosage|medication|blood pressure|symptom/i.test(
        trimmed
      ),
      store_content: false,
      extracted_text: trimmed,
    });
    setSuccessMsg(`Loaded pasted text (${words} words).`);
    setPasteMode(false);
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">
          <Upload size={20} style={{ color: 'var(--color-secondary)' }} />
          Document Upload &amp; Text Extraction
        </h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setPasteMode(!pasteMode)}
          >
            {pasteMode ? 'Switch to File Upload' : 'Paste Text Instead'}
          </button>
          {activeDoc && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                onClearDocument();
                setSuccessMsg('');
                setError('');
              }}
            >
              <Trash2 size={15} />
              Clear
            </button>
          )}
        </div>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {successMsg && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{successMsg}</div>
        </div>
      )}

      {!pasteMode ? (
        <>
          <div
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            aria-label="Upload PDF, DOCX, or TXT document"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) validateAndUpload(f);
                e.target.value = '';
              }}
            />
            {uploading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <Loader2 size={32} className="spin" style={{ color: 'var(--color-secondary)' }} />
                <strong>Extracting text from document...</strong>
              </div>
            ) : (
              <>
                <FileText size={34} style={{ color: 'var(--color-secondary)', marginBottom: 10 }} />
                <div style={{ fontWeight: 600, color: 'var(--color-primary)', marginBottom: 4 }}>
                  Drag and drop your document here, or click to browse
                </div>
                <div style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', marginBottom: 14 }}>
                  Supports PDF (including scanned), DOCX, TXT, and images (PNG/JPG/WEBP) up to 10 MB
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    inputRef.current?.click();
                  }}
                >
                  Browse Files
                </button>
              </>
            )}
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 14,
              fontSize: '0.86rem',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={storeContent}
              onChange={(e) => setStoreContent(e.target.checked)}
            />
            Save extracted document text in local SQLite history (optional — leave unchecked for privacy)
          </label>
        </>
      ) : (
        <div>
          <textarea
            className="textarea"
            rows={6}
            placeholder="Paste an article, medical instruction, lecture note, or policy text here..."
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            aria-label="Paste text content"
          />
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button type="button" className="btn btn-primary" onClick={handleUsePastedText}>
              Use This Text
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPastedText('')}
            >
              Clear Text
            </button>
          </div>
        </div>
      )}

      {/* Quick Sample Loaders */}
      <div
        style={{
          marginTop: 18,
          paddingTop: 16,
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={15} style={{ color: 'var(--color-secondary)' }} />
          Try a sample document:
        </span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={uploading}
            onClick={() => handleSample('medical')}
          >
            Medical Discharge Note
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={uploading}
            onClick={() => handleSample('student')}
          >
            Student Lecture Notes
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={uploading}
            onClick={() => handleSample('workplace')}
          >
            Workplace Policy
          </button>
        </div>
      </div>

      {/* Active Document Preview */}
      {activeDoc && (
        <div
          style={{
            marginTop: 18,
            padding: 16,
            background: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            <strong style={{ color: 'var(--color-primary)' }}>{activeDoc.filename}</strong>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge">{activeDoc.file_type?.toUpperCase()}</span>
              <span className="badge">{formatBytes(activeDoc.file_size)}</span>
              <span className="badge badge-teal">{activeDoc.word_count} words</span>
            </div>
          </div>
          <div
            className="reading-surface"
            style={{
              maxHeight: 140,
              overflowY: 'auto',
              fontSize: '0.9rem',
              color: 'var(--color-text-muted)',
              whiteSpace: 'pre-wrap',
            }}
          >
            {activeDoc.extracted_text}
          </div>
        </div>
      )}
    </div>
  );
}
