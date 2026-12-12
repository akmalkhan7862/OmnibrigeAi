import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileText,
  Info,
  Printer,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';

export function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      className="btn btn-outline btn-sm"
      onClick={handleCopy}
      disabled={!text}
      aria-label={copied ? 'Copied to clipboard' : label}
    >
      {copied ? <Check size={15} /> : <Copy size={15} />}
      {copied ? 'Copied' : label}
    </button>
  );
}

export function ModeBanner({ isDemo, modeLabel }) {
  if (!isDemo) {
    return (
      <div className="alert alert-success" role="status">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Connected to {modeLabel || 'Microsoft Azure OpenAI'}:</strong>{' '}
          Responses are generated using your configured Azure OpenAI deployment.
        </div>
      </div>
    );
  }

  return (
    <div className="alert alert-warning" role="status">
      <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        <strong>Demo Mode Active (Local Fallback):</strong> Azure OpenAI credentials
        are not configured in <code>.env</code>. OmniBridge AI is using deterministic
        local processing so every feature works offline.
      </div>
    </div>
  );
}

export function MedicalDisclaimer({ visible }) {
  if (!visible) return null;
  return (
    <div className="alert alert-warning" role="alert">
      <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        <strong>Healthcare Content Notice:</strong> This document appears to contain
        medical or clinical information. Simplified explanations are for reading
        accessibility only and do not replace professional medical advice.
      </div>
    </div>
  );
}

export function EmptyDocumentNotice({ onGoUpload, onPasteSample }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
      <FileText
        size={40}
        style={{ color: 'var(--color-secondary)', marginBottom: 12 }}
      />
      <h3 style={{ margin: '0 0 8px', color: 'var(--color-primary)' }}>
        No Document Loaded Yet
      </h3>
      <p
        style={{
          margin: '0 auto 20px',
          maxWidth: 480,
          color: 'var(--color-text-muted)',
        }}
      >
        Upload a PDF, DOCX, or TXT file—or load a sample document—to use this
        accessibility tool.
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={onGoUpload}>
          <Upload size={16} />
          Upload Document
        </button>
        {onPasteSample && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => onPasteSample('student')}
          >
            Load Sample Lecture Notes
          </button>
        )}
      </div>
    </div>
  );
}

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>{message}</div>
      {onDismiss && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onDismiss}
          aria-label="Dismiss error"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

export function ExportBar({ title, filenameBase = 'omnibridge_export', sections = [] }) {
  const [exporting, setExporting] = useState(false);

  if (!sections.length) return null;

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleMarkdown = () => {
    const lines = [`# ${title || 'OmniBridge AI Export'}`, ''];
    for (const sec of sections) {
      if (sec.heading) {
        lines.push(`## ${sec.heading}`, '');
      }
      if (Array.isArray(sec.body)) {
        sec.body.forEach((item) => {
          if (String(item).trim()) lines.push(`- ${item}`);
        });
        lines.push('');
      } else if (sec.body) {
        lines.push(String(sec.body), '');
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    downloadBlob(blob, `${filenameBase}.md`);
  };

  const handleDocx = async () => {
    setExporting(true);
    try {
      const blob = await api.exportDocx({
        title: title || 'OmniBridge AI Export',
        filename: `${filenameBase}.docx`,
        sections,
      });
      downloadBlob(blob, `${filenameBase}.docx`);
    } catch {
      // Fallback to Markdown if backend export fails
      handleMarkdown();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={handleMarkdown}
        title="Download as Markdown"
      >
        <Download size={14} />
        .MD
      </button>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={handleDocx}
        disabled={exporting}
        title="Download as Word Document"
      >
        <Download size={14} />
        {exporting ? 'Exporting...' : '.DOCX'}
      </button>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={() => window.print()}
        title="Print or Save as PDF"
      >
        <Printer size={14} />
        Print / PDF
      </button>
    </div>
  );
}
