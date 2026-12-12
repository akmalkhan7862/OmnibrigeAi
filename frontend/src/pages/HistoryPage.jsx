import React, { useState } from 'react';
import { Clock, Eye, History, Trash2 } from 'lucide-react';
import { ErrorBanner } from '../components/CommonUI';

const ACTION_LABELS = {
  simplify: 'AI Simplifier',
  summary: 'Smart Summary',
  translate: 'Translator',
  study: 'Study Mode',
  flashcards: 'Smart Flashcards',
  actions: 'Action Items',
  qa: 'Reading Assistant',
};

export default function HistoryPage({ items, onReopen, onDelete, onRefresh }) {
  const [error, setError] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const handleDelete = async (id) => {
    setError('');
    try {
      await onDelete(id);
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      setError(err.message || 'Failed to delete history entry.');
    }
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Processing History</h1>
          <p className="page-subtitle">
            Reopen saved AI results or remove entries from your local SQLite history.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={onRefresh}>
          Refresh
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {!items || items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <History size={38} style={{ color: 'var(--color-secondary)', marginBottom: 10 }} />
          <h3 style={{ margin: '0 0 6px', color: 'var(--color-primary)' }}>No History Yet</h3>
          <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
            Once you simplify, summarize, translate, or analyze a document, results appear here.
          </p>
        </div>
      ) : (
        <div className="grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {items.map((item) => (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: 16,
                  borderColor: selectedItem?.id === item.id ? 'var(--color-secondary)' : undefined,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                      {item.filename}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                      <span className="badge badge-teal">
                        {ACTION_LABELS[item.action_type] || item.action_type}
                      </span>
                      <span className="badge">
                        {item.mode_used === 'azure_openai' ? 'Azure OpenAI' : 'Demo Mode'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={13} />
                      {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSelectedItem(item)}
                      aria-label={`Inspect ${item.filename}`}
                    >
                      <Eye size={14} />
                      View
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onReopen(item)}
                    >
                      Reopen
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Delete ${item.filename}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Saved Result Preview</h2>
            </div>
            {!selectedItem ? (
              <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
                Select any history entry on the left to preview its saved output, or click
                <strong> Reopen</strong> to load it back into the active tool.
              </p>
            ) : (
              <div className="reading-surface">
                <div style={{ marginBottom: 12 }}>
                  <strong>{selectedItem.filename}</strong> —{' '}
                  <span style={{ color: 'var(--color-text-muted)' }}>
                    {ACTION_LABELS[selectedItem.action_type] || selectedItem.action_type}
                  </span>
                </div>
                <pre
                  style={{
                    background: 'var(--bg-subtle)',
                    padding: 14,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'inherit',
                    fontSize: '0.9rem',
                    margin: 0,
                  }}
                >
                  {JSON.stringify(selectedItem.result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
