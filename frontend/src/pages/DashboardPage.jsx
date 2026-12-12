import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  Clock,
  FileText,
  Globe,
  MessageSquare,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import DocumentUploader from '../components/DocumentUploader';
import { MedicalDisclaimer } from '../components/CommonUI';

const QUICK_FEATURES = [
  { id: 'simplify', title: 'AI Simplifier', desc: 'Plain-language rewrite at 3 reading levels', icon: Sparkles },
  { id: 'summary', title: 'Smart Summary', desc: 'Concise overview, key points & highlights', icon: FileText },
  { id: 'translate', title: 'Translator', desc: 'Tamil, Hindi, French, Spanish & more', icon: Globe },
  { id: 'speech', title: 'Text-to-Speech', desc: 'Voice narration with speed & highlights', icon: Volume2 },
  { id: 'study', title: 'Study Mode', desc: 'Revision notes, MCQs & Q&A pairs', icon: BookOpen },
  { id: 'actions', title: 'Action Items', desc: 'Interactive task checklist extraction', icon: CheckSquare },
  { id: 'assistant', title: 'Reading Assistant', desc: 'Ask grounded questions on your document', icon: MessageSquare },
];

export default function DashboardPage({
  activeDoc,
  onDocumentLoaded,
  onClearDocument,
  onNavigate,
  onMakeAccessible,
  stats,
  recentDocs,
  onLoadRecentDoc,
}) {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Welcome to OmniBridge AI</h1>
        <p className="page-subtitle">
          Upload a document or select a sample to simplify, summarize, translate, listen, or study.
        </p>
      </div>

      <MedicalDisclaimer visible={activeDoc?.is_medical_sensitive} />

      {/* Processing Statistics */}
      <div className="grid-3" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            Documents Processed
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-primary)' }}>
            {stats?.total_documents ?? 0}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            Words Made Accessible
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-secondary)' }}>
            {(stats?.total_words_processed ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: 4 }}>
            AI Operations Completed
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-primary)' }}>
            {stats?.total_actions ?? 0}
          </div>
        </div>
      </div>

      {/* Document Upload */}
      <div style={{ marginBottom: 24 }}>
        <DocumentUploader
          activeDoc={activeDoc}
          onDocumentLoaded={onDocumentLoaded}
          onClearDocument={onClearDocument}
        />
      </div>

      {activeDoc && onMakeAccessible && (
        <div
          className="card"
          style={{
            marginBottom: 24,
            background: 'var(--color-secondary-soft)',
            borderColor: 'var(--color-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-primary)' }}>
              One-Click Accessibility Ready
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
              Automatically simplify, summarize, extract key vocabulary, deadlines, action items, audio, and DOCX export for <strong>{activeDoc.filename}</strong>.
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={onMakeAccessible}>
            <Wand2 size={16} />
            Make This Document Accessible
          </button>
        </div>
      )}

      {/* Quick-Access Feature Cards */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: '1.15rem', color: 'var(--color-primary)', margin: '0 0 12px' }}>
          Accessibility &amp; Clarity Tools
        </h2>
        <div className="grid-4">
          {QUICK_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.id}
                type="button"
                className="card feature-card"
                style={{ textAlign: 'left' }}
                onClick={() => onNavigate(f.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <Icon size={20} style={{ color: 'var(--color-secondary)' }} />
                  <ArrowRight size={15} style={{ color: 'var(--color-text-muted)' }} />
                </div>
                <div style={{ fontWeight: 600, color: 'var(--color-primary)', marginBottom: 4 }}>
                  {f.title}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                  {f.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recently Processed Documents */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Clock size={19} style={{ color: 'var(--color-secondary)' }} />
            Recently Processed Documents
          </h2>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onNavigate('history')}
          >
            View Full History
          </button>
        </div>

        {!recentDocs || recentDocs.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
            No documents processed yet. Upload a PDF, DOCX, or TXT file above to get started.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentDocs.map((doc) => (
              <div
                key={doc.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--color-border)',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                    {doc.filename}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    {doc.word_count} words • {doc.file_type.toUpperCase()} •{' '}
                    {new Date(doc.created_at).toLocaleString()}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {doc.is_medical_sensitive ? (
                    <span className="badge">Medical Notice</span>
                  ) : null}
                  {doc.store_content ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onLoadRecentDoc(doc.id)}
                    >
                      Reopen
                    </button>
                  ) : (
                    <span className="badge" title="Content was not stored for privacy">
                      Metadata Only
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
