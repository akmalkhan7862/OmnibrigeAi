import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Loader2,
  Pause,
  Play,
  Sliders,
  Sparkles,
  Square,
  Volume2,
  Wand2,
} from 'lucide-react';
import { api } from '../api/client';
import {
  CopyButton,
  EmptyDocumentNotice,
  ErrorBanner,
  ExportBar,
  MedicalDisclaimer,
} from '../components/CommonUI';

const DATE_DEADLINE_REGEX =
  /\b(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,\s*\d{4})?|within\s+\d+\s+(?:day|days|week|weeks|month|months|hour|hours)|deadline|due\s+(?:date|by|on)|schedule\s+a?\s*follow-up|every\s+(?:morning|evening|day|week)|twice\s+daily|once\s+daily)\b/i;

function extractDatesAndDeadlines(text) {
  if (!text) return [];
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const matches = [];
  const seen = new Set();
  for (const s of sentences) {
    if (DATE_DEADLINE_REGEX.test(s) && !seen.has(s.toLowerCase())) {
      seen.add(s.toLowerCase());
      matches.push(s);
    }
    if (matches.length >= 6) break;
  }
  return matches;
}

export default function OneClickAccessibilityPage({
  activeDoc,
  onGoUpload,
  onLoadSample,
  onActionComplete,
  prefs,
  onUpdatePrefs,
  autoRunSignal = 0,
}) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [simplifyData, setSimplifyData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [tasks, setTasks] = useState([]);

  // Text-to-speech state
  const [ttsStatus, setTtsStatus] = useState('idle'); // idle | playing | paused
  const [ttsRate, setTtsRate] = useState(1.0);
  const cancelledRef = useRef(false);

  const datesAndDeadlines = useMemo(
    () => extractDatesAndDeadlines(activeDoc?.extracted_text || ''),
    [activeDoc?.extracted_text]
  );

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      window.speechSynthesis?.cancel();
    };
  }, []);

  const runOneClick = useCallback(async () => {
    if (!activeDoc?.extracted_text) return;
    setError('');
    setSuccessMsg('');
    setLoading(true);
    setProgress(15);
    setProgressLabel('Step 1/3: Simplifying language, vocabulary & readability...');

    const payload = {
      text: activeDoc.extracted_text,
      document_id: activeDoc.document_id || null,
      filename: activeDoc.filename || 'Document',
    };

    try {
      const simp = await api.simplify({ ...payload, level: 'simple' });
      setSimplifyData(simp);
      setProgress(50);
      setProgressLabel('Step 2/3: Generating summary & key highlights...');

      const summ = await api.summarize(payload);
      setSummaryData(summ);
      setProgress(80);
      setProgressLabel('Step 3/3: Extracting action items & deadlines...');

      const act = await api.extractActions(payload);
      setTasks(act.actions || []);
      setProgress(100);
      setProgressLabel('Complete!');
      setSuccessMsg(
        `One-Click Accessibility complete for "${activeDoc.filename}".`
      );
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Failed to run One-Click Accessibility.');
      setProgress(0);
      setProgressLabel('');
    } finally {
      setLoading(false);
    }
  }, [activeDoc, onActionComplete]);

  useEffect(() => {
    if (autoRunSignal > 0 && activeDoc?.extracted_text && !loading) {
      runOneClick();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRunSignal]);

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handlePlayTts = () => {
    if (!('speechSynthesis' in window)) {
      setError('Your browser does not support Web Speech Synthesis.');
      return;
    }
    const textToRead = simplifyData?.simplified_text || activeDoc?.extracted_text;
    if (!textToRead) return;

    if (ttsStatus === 'paused') {
      window.speechSynthesis.resume();
      setTtsStatus('playing');
      return;
    }

    window.speechSynthesis.cancel();
    cancelledRef.current = false;
    const utter = new SpeechSynthesisUtterance(textToRead);
    utter.rate = ttsRate;
    utter.onend = () => {
      if (!cancelledRef.current) setTtsStatus('idle');
    };
    utter.onerror = () => setTtsStatus('idle');
    setTtsStatus('playing');
    window.speechSynthesis.speak(utter);
  };

  const handlePauseTts = () => {
    if (!('speechSynthesis' in window)) return;
    if (ttsStatus === 'playing') {
      window.speechSynthesis.pause();
      setTtsStatus('paused');
    }
  };

  const handleStopTts = () => {
    cancelledRef.current = true;
    window.speechSynthesis?.cancel();
    setTtsStatus('idle');
  };

  if (!activeDoc) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">One-Click Accessibility</h1>
          <p className="page-subtitle">
            Transform any document into a simplified, summarized, dyslexia-friendly, and audio-ready package in one click.
          </p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  const hasResults = Boolean(simplifyData || summaryData);

  const exportSections = hasResults
    ? [
        ...(summaryData?.summary
          ? [{ heading: 'Short & Clear Summary', body: summaryData.summary }]
          : []),
        ...(summaryData?.key_points?.length
          ? [{ heading: 'Key Points', body: summaryData.key_points }]
          : []),
        ...(summaryData?.highlights?.length
          ? [{ heading: 'Important Highlights', body: summaryData.highlights }]
          : []),
        ...(simplifyData?.simplified_text
          ? [{ heading: 'Simplified Document', body: simplifyData.simplified_text }]
          : []),
        ...(simplifyData?.key_terms?.length
          ? [
              {
                heading: 'Difficult Vocabulary Explained',
                body: simplifyData.key_terms.map(
                  (kt) => `${kt.term}: ${kt.plain_meaning}`
                ),
              },
            ]
          : []),
        ...(datesAndDeadlines.length
          ? [{ heading: 'Important Dates & Deadlines', body: datesAndDeadlines }]
          : []),
        ...(tasks.length
          ? [
              {
                heading: 'Action Items',
                body: tasks.map(
                  (t) => `[${t.completed ? 'x' : ' '}] ${t.task} (${t.priority})`
                ),
              },
            ]
          : []),
      ]
    : [];

  return (
    <div>
      <div
        className="page-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">One-Click Accessibility</h1>
          <p className="page-subtitle">
            Complete accessibility package for <strong>{activeDoc.filename}</strong>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={runOneClick}
          >
            {loading ? <Loader2 size={16} className="spin" /> : <Wand2 size={16} />}
            {loading ? 'Processing Document...' : 'Make This Document Accessible'}
          </button>
          {hasResults && (
            <ExportBar
              title={`Accessible Edition — ${activeDoc.filename}`}
              filenameBase={`${activeDoc.filename.replace(/\.[^.]+$/, '')}_accessible`}
              sections={exportSections}
            />
          )}
        </div>
      </div>

      <MedicalDisclaimer visible={activeDoc.is_medical_sensitive} />
      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {successMsg && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{successMsg}</div>
        </div>
      )}

      {loading && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.9rem', fontWeight: 600 }}>
            <span>{progressLabel}</span>
            <span>{progress}%</span>
          </div>
          <div
            style={{
              height: 10,
              background: 'var(--bg-subtle)',
              borderRadius: 999,
              overflow: 'hidden',
              border: '1px solid var(--color-border)',
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                background: 'var(--color-secondary)',
                transition: 'width 250ms ease',
              }}
            />
          </div>
        </div>
      )}

      {/* Accessible Reading Controls & Text-to-Speech */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h2 className="card-title">
            <Sliders size={18} style={{ color: 'var(--color-secondary)' }} />
            Reading Layout &amp; Audio Playback
          </h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handlePlayTts}
              disabled={ttsStatus === 'playing'}
            >
              <Play size={14} />
              {ttsStatus === 'paused' ? 'Resume Audio' : 'Listen'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handlePauseTts}
              disabled={ttsStatus !== 'playing'}
            >
              <Pause size={14} />
              Pause
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleStopTts}
              disabled={ttsStatus === 'idle'}
            >
              <Square size={14} />
              Stop
            </button>
          </div>
        </div>

        <div className="grid-3" style={{ gap: 16 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: 4 }}>
              <label htmlFor="oneclick-font-size">Font Size</label>
              <span>{prefs.font_size}px</span>
            </div>
            <input
              id="oneclick-font-size"
              type="range"
              min={14}
              max={24}
              step={1}
              value={prefs.font_size}
              onChange={(e) => onUpdatePrefs({ ...prefs, font_size: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: 4 }}>
              <label htmlFor="oneclick-line-spacing">Line Spacing</label>
              <span>{prefs.line_spacing.toFixed(1)}x</span>
            </div>
            <input
              id="oneclick-line-spacing"
              type="range"
              min={1.3}
              max={2.2}
              step={0.1}
              value={prefs.line_spacing}
              onChange={(e) => onUpdatePrefs({ ...prefs, line_spacing: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: 4 }}>
              <label htmlFor="oneclick-tts-rate">
                <Volume2 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Audio Speed
              </label>
              <span>{ttsRate.toFixed(1)}x</span>
            </div>
            <input
              id="oneclick-tts-rate"
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={ttsRate}
              onChange={(e) => setTtsRate(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        </div>
      </div>

      {!hasResults && !loading && (
        <div className="card" style={{ textAlign: 'center', padding: '36px 24px' }}>
          <Sparkles size={34} style={{ color: 'var(--color-secondary)', marginBottom: 10 }} />
          <h2 style={{ margin: '0 0 8px', color: 'var(--color-primary)' }}>
            Ready to Make &ldquo;{activeDoc.filename}&rdquo; Accessible
          </h2>
          <p style={{ margin: '0 auto 18px', maxWidth: 520, color: 'var(--color-text-muted)' }}>
            Click <strong>Make This Document Accessible</strong> above to generate a simplified version,
            summary, key highlights, vocabulary guide, readability comparison, dates &amp; action items, and DOCX export.
          </p>
          <button type="button" className="btn btn-primary" onClick={runOneClick}>
            <Wand2 size={16} />
            Make This Document Accessible
          </button>
        </div>
      )}

      {hasResults && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Readability Comparison */}
          {simplifyData?.original_readability && simplifyData?.simplified_readability && (
            <div className="grid-2" style={{ gap: 14 }}>
              <div className="card">
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                  Original Readability
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 4 }}>
                  Grade {simplifyData.original_readability.grade_level} · {simplifyData.original_readability.label}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  Reading Ease: {simplifyData.original_readability.reading_ease}/100 · Avg{' '}
                  {simplifyData.original_readability.avg_sentence_length} words/sentence
                </div>
              </div>
              <div
                className="card"
                style={{
                  background: 'var(--color-secondary-soft)',
                  borderColor: 'var(--color-secondary)',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                  Simplified Readability
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: 4, color: 'var(--color-primary)' }}>
                  Grade {simplifyData.simplified_readability.grade_level} · {simplifyData.simplified_readability.label}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginTop: 4 }}>
                  Reading Ease: {simplifyData.simplified_readability.reading_ease}/100 · Avg{' '}
                  {simplifyData.simplified_readability.avg_sentence_length} words/sentence
                </div>
              </div>
            </div>
          )}

          {/* Side-by-Side Original vs Simplified */}
          <div className="grid-2">
            <div className="card reading-surface">
              <div className="card-header">
                <h2 className="card-title">Original Document</h2>
                <CopyButton text={activeDoc.extracted_text} />
              </div>
              <div style={{ whiteSpace: 'pre-wrap', maxHeight: 380, overflowY: 'auto', color: 'var(--color-text-muted)' }}>
                {activeDoc.extracted_text}
              </div>
            </div>

            <div className="card reading-surface">
              <div className="card-header">
                <h2 className="card-title">
                  Simplified Version
                  <span className="badge badge-teal">Simple</span>
                </h2>
                <CopyButton text={simplifyData?.simplified_text || ''} />
              </div>
              <div style={{ whiteSpace: 'pre-wrap', maxHeight: 380, overflowY: 'auto' }}>
                {simplifyData?.simplified_text}
              </div>
            </div>
          </div>

          {/* Summary & Highlights */}
          {summaryData && (
            <div className="grid-2">
              <div className="card reading-surface">
                <div className="card-header">
                  <h2 className="card-title">Short &amp; Clear Summary</h2>
                  <CopyButton text={summaryData.summary} />
                </div>
                <p style={{ margin: 0 }}>{summaryData.summary}</p>
              </div>

              <div className="card reading-surface">
                <div className="card-header">
                  <h2 className="card-title">Key Points &amp; Highlights</h2>
                </div>
                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(summaryData.key_points || []).map((pt, i) => (
                    <li key={`kp-${i}`}>{pt}</li>
                  ))}
                  {(summaryData.highlights || []).map((hl, i) => (
                    <li key={`hl-${i}`} style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
                      {hl}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Difficult Vocabulary */}
          {simplifyData?.key_terms?.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Difficult Vocabulary Explained</h2>
              </div>
              <div className="grid-2">
                {simplifyData.key_terms.map((kt, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <strong style={{ color: 'var(--color-primary)' }}>{kt.term}:</strong>{' '}
                    <span style={{ color: 'var(--color-text-muted)' }}>{kt.plain_meaning}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dates, Deadlines & Action Items */}
          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <Calendar size={18} style={{ color: 'var(--color-secondary)' }} />
                  Important Dates &amp; Deadlines
                </h2>
              </div>
              {datesAndDeadlines.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                  No explicit dates or deadlines detected in this document.
                </p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {datesAndDeadlines.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">
                  <CheckSquare size={18} style={{ color: 'var(--color-secondary)' }} />
                  Action Items ({tasks.filter((t) => t.completed).length}/{tasks.length})
                </h2>
              </div>
              {tasks.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                  No action items extracted from this document.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {tasks.map((task) => (
                    <label
                      key={task.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: 10,
                        borderRadius: 'var(--radius-sm)',
                        background: task.completed ? 'var(--color-success-bg)' : 'var(--bg-subtle)',
                        border: '1px solid var(--color-border)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(task.completed)}
                        onChange={() => toggleTask(task.id)}
                        style={{ marginTop: 3, width: 17, height: 17 }}
                      />
                      <span
                        style={{
                          flex: 1,
                          textDecoration: task.completed ? 'line-through' : 'none',
                          color: task.completed ? 'var(--color-text-muted)' : 'var(--color-text)',
                        }}
                      >
                        {task.task}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
