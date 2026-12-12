import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Download,
  Globe,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { api } from '../api/client';
import {
  CopyButton,
  EmptyDocumentNotice,
  ErrorBanner,
  ExportBar,
  MedicalDisclaimer,
} from '../components/CommonUI';

/* -------------------- 1. AI SIMPLIFIER -------------------- */
export function SimplifyView({ activeDoc, onGoUpload, onLoadSample, initialResult, onActionComplete }) {
  const [level, setLevel] = useState(initialResult?.level || 'simple');
  const [customText, setCustomText] = useState('');
  const [result, setResult] = useState(initialResult || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialResult) setResult(initialResult);
  }, [initialResult]);

  const sourceText = customText.trim() || activeDoc?.extracted_text || '';

  const handleSimplify = async () => {
    if (!sourceText) return;
    setError('');
    setLoading(true);
    try {
      const data = await api.simplify({
        text: sourceText,
        level,
        document_id: activeDoc?.document_id || null,
        filename: activeDoc?.filename || 'Custom Text',
      });
      setResult(data);
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Failed to simplify text.');
    } finally {
      setLoading(false);
    }
  };

  if (!activeDoc && !customText.trim()) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">AI Simplifier</h1>
          <p className="page-subtitle">Convert complex sentences into clear, accessible language.</p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">AI Simplifier</h1>
        <p className="page-subtitle">
          Choose an explanation level and turn dense text into plain, easy-to-read language.
        </p>
      </div>

      <MedicalDisclaimer visible={activeDoc?.is_medical_sensitive} />
      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div className="segmented" role="group" aria-label="Explanation level">
            {['simple', 'medium', 'detailed'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={level === lvl ? 'active' : ''}
                onClick={() => setLevel(lvl)}
              >
                {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setCustomText('');
                setResult(null);
              }}
            >
              <RotateCcw size={14} />
              Reset
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading || !sourceText}
              onClick={handleSimplify}
            >
              {loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
              {loading ? 'Simplifying...' : 'Simplify Document'}
            </button>
          </div>
        </div>

        <label htmlFor="simplify-input" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: 6 }}>
          Source Text (optional override — leave as-is to use uploaded document)
        </label>
        <textarea
          id="simplify-input"
          className="textarea"
          rows={4}
          value={customText}
          placeholder={activeDoc?.extracted_text?.slice(0, 300) + '...'}
          onChange={(e) => setCustomText(e.target.value)}
        />
      </div>

      {result && (
        <div className="card reading-surface">
          <div className="card-header">
            <h2 className="card-title">
              Simplified Output
              <span className="badge badge-teal">{result.level}</span>
              {result.is_demo && <span className="badge">Demo Mode</span>}
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <CopyButton text={result.simplified_text} />
              <ExportBar
                title={`Simplified (${result.level}) — ${activeDoc?.filename || 'Document'}`}
                filenameBase="simplified_document"
                sections={[
                  { heading: 'Overview', body: result.explanation },
                  { heading: 'Simplified Text', body: result.simplified_text },
                  ...(result.key_terms?.length
                    ? [{
                        heading: 'Key Terms Explained',
                        body: result.key_terms.map((kt) => `${kt.term}: ${kt.plain_meaning}`),
                      }]
                    : []),
                ]}
              />
            </div>
          </div>

          <div
            style={{
              padding: 14,
              background: 'var(--color-secondary-soft)',
              borderRadius: 'var(--radius-sm)',
              marginBottom: 16,
              fontSize: '0.94rem',
            }}
          >
            {result.explanation}
          </div>

          {result.original_readability && result.simplified_readability && (
            <div
              className="grid-2"
              style={{
                marginBottom: 16,
                gap: 12,
              }}
            >
              <div
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                  Original Readability
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                  Grade {result.original_readability.grade_level} · {result.original_readability.label}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                  Ease: {result.original_readability.reading_ease}/100 · Avg {result.original_readability.avg_sentence_length} words/sentence
                </div>
              </div>
              <div
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-secondary-soft)',
                  border: '1px solid var(--color-secondary)',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
                  Simplified Readability
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4, color: 'var(--color-primary)' }}>
                  Grade {result.simplified_readability.grade_level} · {result.simplified_readability.label}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                  Ease: {result.simplified_readability.reading_ease}/100 · Avg {result.simplified_readability.avg_sentence_length} words/sentence
                </div>
              </div>
            </div>
          )}

          <div style={{ whiteSpace: 'pre-wrap', marginBottom: 18 }}>
            {result.simplified_text}
          </div>

          {result.key_terms?.length > 0 && (
            <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 14 }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '0.98rem', color: 'var(--color-primary)' }}>
                Key Terms Explained
              </h3>
              <div className="grid-2">
                {result.key_terms.map((kt, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 10,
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
        </div>
      )}
    </div>
  );
}

/* -------------------- 2. SMART SUMMARY -------------------- */
export function SummaryView({ activeDoc, onGoUpload, onLoadSample, initialResult, onActionComplete }) {
  const [result, setResult] = useState(initialResult || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialResult) setResult(initialResult);
  }, [initialResult]);

  const handleSummarize = async () => {
    if (!activeDoc?.extracted_text) return;
    setError('');
    setLoading(true);
    try {
      const data = await api.summarize({
        text: activeDoc.extracted_text,
        document_id: activeDoc.document_id || null,
        filename: activeDoc.filename,
      });
      setResult(data);
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Failed to summarize.');
    } finally {
      setLoading(false);
    }
  };

  if (!activeDoc && !result) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Smart Summary</h1>
          <p className="page-subtitle">Get concise summaries, key points, and critical highlights.</p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Smart Summary</h1>
          <p className="page-subtitle">Concise overview and critical takeaways from {activeDoc?.filename || 'Saved Result'}.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {result && (
            <button type="button" className="btn btn-outline" onClick={() => setResult(null)}>
              Clear
            </button>
          )}
          <button type="button" className="btn btn-primary" disabled={loading} onClick={handleSummarize}>
            {loading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            {loading ? 'Summarizing...' : 'Generate Summary'}
          </button>
        </div>
      </div>

      <MedicalDisclaimer visible={activeDoc?.is_medical_sensitive} />
      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card reading-surface">
            <div className="card-header">
              <h2 className="card-title">
                Executive Summary
                {result.is_demo && <span className="badge">Demo Mode</span>}
              </h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <CopyButton text={result.summary} />
                <ExportBar
                  title={`Smart Summary — ${activeDoc?.filename || 'Document'}`}
                  filenameBase="smart_summary"
                  sections={[
                    { heading: 'Executive Summary', body: result.summary },
                    ...(result.key_points?.length ? [{ heading: 'Key Points', body: result.key_points }] : []),
                    ...(result.highlights?.length ? [{ heading: 'Critical Highlights', body: result.highlights }] : []),
                  ]}
                />
              </div>
            </div>
            <p style={{ margin: 0 }}>{result.summary}</p>
          </div>

          <div className="grid-2">
            <div className="card reading-surface">
              <div className="card-header">
                <h2 className="card-title">Key Points</h2>
                <CopyButton text={(result.key_points || []).join('\n• ')} />
              </div>
              <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(result.key_points || []).map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>

            <div className="card reading-surface">
              <div className="card-header">
                <h2 className="card-title">Important Highlights</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(result.highlights || []).map((hl, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--color-warning-bg)',
                      border: '1px solid var(--color-warning-border)',
                      color: 'var(--color-warning-text)',
                      fontSize: '0.92rem',
                    }}
                  >
                    {hl}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------- 3. LANGUAGE TRANSLATOR -------------------- */
const LANGUAGES = ['Tamil', 'Hindi', 'French', 'Spanish', 'German', 'Japanese', 'Arabic', 'English'];

export function TranslateView({ activeDoc, onGoUpload, onLoadSample, initialResult, onActionComplete }) {
  const [targetLang, setTargetLang] = useState(initialResult?.target_language || 'Tamil');
  const [result, setResult] = useState(initialResult || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialResult) setResult(initialResult);
  }, [initialResult]);

  const handleTranslate = async () => {
    if (!activeDoc?.extracted_text) return;
    setError('');
    setLoading(true);
    try {
      const data = await api.translate({
        text: activeDoc.extracted_text,
        target_language: targetLang,
        document_id: activeDoc.document_id || null,
        filename: activeDoc.filename,
      });
      setResult(data);
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!activeDoc && !result) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Language Translator</h1>
          <p className="page-subtitle">Translate documents into Tamil, Hindi, French, Spanish, and more.</p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Language Translator</h1>
        <p className="page-subtitle">Side-by-side original and translated document reading.</p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <label htmlFor="lang-select" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>
            Target Language:
          </label>
          <select
            id="lang-select"
            className="select"
            style={{ width: 200 }}
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-primary" disabled={loading} onClick={handleTranslate}>
            {loading ? <Loader2 size={16} className="spin" /> : <Globe size={16} />}
            {loading ? 'Translating...' : 'Translate Document'}
          </button>
          {result && (
            <button type="button" className="btn btn-outline" onClick={() => setResult(null)}>
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card reading-surface">
          <div className="card-header">
            <h2 className="card-title">Original Document</h2>
            <CopyButton text={activeDoc?.extracted_text || ''} />
          </div>
          <div style={{ whiteSpace: 'pre-wrap', maxHeight: 420, overflowY: 'auto' }}>
            {activeDoc?.extracted_text || 'Original document text was not stored.'}
          </div>
        </div>

        <div className="card reading-surface">
          <div className="card-header">
            <h2 className="card-title">
              Translated ({result?.target_language || targetLang})
              {result?.is_demo && <span className="badge">Demo Mode</span>}
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <CopyButton text={result?.translated_text || ''} />
              {result && (
                <ExportBar
                  title={`Translation (${result.target_language}) — ${activeDoc?.filename || 'Document'}`}
                  filenameBase={`translation_${result.target_language.toLowerCase()}`}
                  sections={[
                    { heading: `Translated Text (${result.target_language})`, body: result.translated_text },
                  ]}
                />
              )}
            </div>
          </div>
          {!result ? (
            <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>
              Select a target language and click <strong>Translate Document</strong>.
            </p>
          ) : (
            <>
              {result.notes && (
                <div className="alert alert-warning" style={{ fontSize: '0.84rem' }}>
                  {result.notes}
                </div>
              )}
              <div style={{ whiteSpace: 'pre-wrap', maxHeight: 380, overflowY: 'auto' }}>
                {result.translated_text}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------- 4. TEXT-TO-SPEECH -------------------- */
export function SpeechView({ activeDoc, onGoUpload, onLoadSample }) {
  const [voices, setVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');
  const [rate, setRate] = useState(1.0);
  const [status, setStatus] = useState('idle'); // idle | playing | paused
  const [activeSentenceIdx, setActiveSentenceIdx] = useState(-1);
  const [downloadingAudio, setDownloadingAudio] = useState(false);
  const [error, setError] = useState('');
  const cancelledRef = useRef(false);

  const sentences = (activeDoc?.extracted_text || '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  useEffect(() => {
    if (!('speechSynthesis' in window)) {
      setError('Your browser does not support Web Speech Synthesis.');
      return;
    }
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !selectedVoiceURI) {
        const eng = list.find((v) => v.lang.startsWith('en')) || list[0];
        setSelectedVoiceURI(eng.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [selectedVoiceURI]);

  const speakFrom = (startIndex) => {
    if (!('speechSynthesis' in window) || sentences.length === 0) return;
    window.speechSynthesis.cancel();
    cancelledRef.current = false;
    setStatus('playing');

    const speakNext = (idx) => {
      if (cancelledRef.current || idx >= sentences.length) {
        setStatus('idle');
        setActiveSentenceIdx(-1);
        return;
      }
      setActiveSentenceIdx(idx);
      const utter = new SpeechSynthesisUtterance(sentences[idx]);
      const voice = voices.find((v) => v.voiceURI === selectedVoiceURI);
      if (voice) utter.voice = voice;
      utter.rate = rate;
      utter.onend = () => {
        if (!cancelledRef.current) speakNext(idx + 1);
      };
      utter.onerror = () => {
        setStatus('idle');
        setActiveSentenceIdx(-1);
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext(startIndex);
  };

  const handlePauseResume = () => {
    if (!('speechSynthesis' in window)) return;
    if (status === 'playing') {
      window.speechSynthesis.pause();
      setStatus('paused');
    } else if (status === 'paused') {
      window.speechSynthesis.resume();
      setStatus('playing');
    }
  };

  const handleStop = () => {
    cancelledRef.current = true;
    window.speechSynthesis?.cancel();
    setStatus('idle');
    setActiveSentenceIdx(-1);
  };

  const handleDownloadMp3 = async () => {
    if (!activeDoc?.extracted_text) return;
    setError('');
    setDownloadingAudio(true);
    try {
      const blob = await api.downloadTtsAudio({
        text: activeDoc.extracted_text,
        rate,
        filename: (activeDoc.filename || 'narration').replace(/\.[^.]+$/, ''),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(activeDoc.filename || 'narration').replace(/\.[^.]+$/, '')}.mp3`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Could not download MP3 audio.');
    } finally {
      setDownloadingAudio(false);
    }
  };

  if (!activeDoc) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Text-to-Speech Narration</h1>
          <p className="page-subtitle">Listen to your document with adjustable speed and live sentence highlighting.</p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Text-to-Speech Narration</h1>
        <p className="page-subtitle">
          Powered by Browser Web Speech API with sentence-by-sentence visual tracking.
        </p>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => speakFrom(activeSentenceIdx >= 0 ? activeSentenceIdx : 0)}
            disabled={status === 'playing'}
          >
            <Play size={16} />
            Play
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handlePauseResume}
            disabled={status === 'idle'}
          >
            <Pause size={16} />
            {status === 'paused' ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleStop}
            disabled={status === 'idle'}
          >
            <Square size={16} />
            Stop
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownloadMp3}
            disabled={downloadingAudio}
          >
            {downloadingAudio ? <Loader2 size={16} className="spin" /> : <Download size={16} />}
            {downloadingAudio ? 'Generating...' : 'Download MP3'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
            <label htmlFor="voice-select" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
              Voice:
            </label>
            <select
              id="voice-select"
              className="select"
              style={{ width: 220 }}
              value={selectedVoiceURI}
              onChange={(e) => setSelectedVoiceURI(e.target.value)}
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>

            <label htmlFor="rate-range" style={{ fontSize: '0.86rem', fontWeight: 600 }}>
              Speed ({rate.toFixed(1)}x):
            </label>
            <input
              id="rate-range"
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="card reading-surface">
        <div className="card-header">
          <h2 className="card-title">
            <Volume2 size={19} style={{ color: 'var(--color-secondary)' }} />
            Reading View (Click any sentence to start from there)
          </h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sentences.map((sent, idx) => (
            <div
              key={idx}
              onClick={() => speakFrom(idx)}
              style={{
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                background: idx === activeSentenceIdx ? 'var(--color-secondary-soft)' : 'transparent',
                borderLeft: idx === activeSentenceIdx ? '4px solid var(--color-secondary)' : '4px solid transparent',
                fontWeight: idx === activeSentenceIdx ? 600 : 400,
              }}
            >
              {sent}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------- 5. STUDY MODE -------------------- */
export function StudyView({ activeDoc, onGoUpload, onLoadSample, initialResult, onActionComplete }) {
  const [result, setResult] = useState(initialResult || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [answers, setAnswers] = useState({});

  useEffect(() => {
    if (initialResult) setResult(initialResult);
  }, [initialResult]);

  const handleGenerate = async () => {
    if (!activeDoc?.extracted_text) return;
    setError('');
    setLoading(true);
    setAnswers({});
    try {
      const data = await api.studyMode({
        text: activeDoc.extracted_text,
        document_id: activeDoc.document_id || null,
        filename: activeDoc.filename,
      });
      setResult(data);
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Failed to generate study materials.');
    } finally {
      setLoading(false);
    }
  };

  if (!activeDoc && !result) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Study Mode</h1>
          <p className="page-subtitle">Generate revision notes, key topics, MCQs, and Q&amp;A pairs.</p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Study Mode</h1>
          <p className="page-subtitle">Active learning tools built from {activeDoc?.filename || 'Saved Result'}.</p>
        </div>
        <button type="button" className="btn btn-primary" disabled={loading} onClick={handleGenerate}>
          {loading ? <Loader2 size={16} className="spin" /> : <BookOpen size={16} />}
          {loading ? 'Generating...' : 'Generate Study Pack'}
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Topics */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                Important Topics
                {result.is_demo && <span className="badge">Demo Mode</span>}
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(result.topics || []).map((t, i) => (
                <span key={i} className="badge badge-teal" style={{ fontSize: '0.86rem', padding: '5px 12px' }}>
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Revision Notes */}
          <div className="card reading-surface">
            <div className="card-header">
              <h2 className="card-title">Revision Notes</h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <CopyButton text={(result.revision_notes || []).join('\n')} />
                <ExportBar
                  title={`Study Guide — ${activeDoc?.filename || 'Document'}`}
                  filenameBase="study_guide"
                  sections={[
                    { heading: 'Revision Notes', body: result.revision_notes || [] },
                    ...(result.qa_pairs?.length
                      ? [{
                          heading: 'Q&A Review',
                          body: result.qa_pairs.map((qa) => `Q: ${qa.question} | A: ${qa.answer}`),
                        }]
                      : []),
                  ]}
                />
              </div>
            </div>
            <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(result.revision_notes || []).map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>
          </div>

          {/* Interactive MCQs */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Practice Multiple-Choice Questions</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {(result.mcqs || []).map((mcq, qIdx) => {
                const chosen = answers[qIdx];
                return (
                  <div key={qIdx} style={{ padding: 14, background: 'var(--bg-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
                    <div style={{ fontWeight: 600, marginBottom: 10 }}>
                      {qIdx + 1}. {mcq.question}
                    </div>
                    <div className="grid-2" style={{ gap: 8 }}>
                      {mcq.options.map((opt, oIdx) => {
                        const isChosen = chosen === oIdx;
                        const isCorrect = oIdx === mcq.correct_index;
                        let bg = 'var(--bg-surface)';
                        let border = 'var(--color-border)';
                        if (chosen !== undefined) {
                          if (isCorrect) {
                            bg = 'var(--color-success-bg)';
                            border = 'var(--color-success-border)';
                          } else if (isChosen) {
                            bg = 'var(--color-error-bg)';
                            border = 'var(--color-error-border)';
                          }
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            style={{
                              textAlign: 'left',
                              padding: '10px 12px',
                              borderRadius: 'var(--radius-sm)',
                              border: `1px solid ${border}`,
                              background: bg,
                              cursor: 'pointer',
                              color: 'var(--color-text)',
                            }}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {chosen !== undefined && (
                      <div style={{ marginTop: 10, fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
                        <strong>Explanation:</strong> {mcq.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Q&A Pairs */}
          <div className="card reading-surface">
            <div className="card-header">
              <h2 className="card-title">Question &amp; Answer Pairs</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(result.qa_pairs || []).map((qa, i) => (
                <div key={i} style={{ paddingBottom: 12, borderBottom: '1px solid var(--color-border)' }}>
                  <div style={{ fontWeight: 600, color: 'var(--color-primary)', marginBottom: 4 }}>
                    Q: {qa.question}
                  </div>
                  <div style={{ color: 'var(--color-text-muted)' }}>A: {qa.answer}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------- 6. ACTION ITEM GENERATOR -------------------- */
export function ActionsView({ activeDoc, onGoUpload, onLoadSample, initialResult, onActionComplete }) {
  const [tasks, setTasks] = useState(initialResult?.actions || []);
  const [isDemo, setIsDemo] = useState(initialResult?.is_demo ?? false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialResult?.actions) {
      setTasks(initialResult.actions);
      setIsDemo(Boolean(initialResult.is_demo));
    }
  }, [initialResult]);

  const handleExtract = async () => {
    if (!activeDoc?.extracted_text) return;
    setError('');
    setLoading(true);
    try {
      const data = await api.extractActions({
        text: activeDoc.extracted_text,
        document_id: activeDoc.document_id || null,
        filename: activeDoc.filename,
      });
      setTasks(data.actions || []);
      setIsDemo(Boolean(data.is_demo));
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Failed to extract action items.');
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  if (!activeDoc && tasks.length === 0) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Action Item Generator</h1>
          <p className="page-subtitle">Turn instructions, emails, or notes into an interactive checklist.</p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">Action Item Generator</h1>
          <p className="page-subtitle">Extract actionable tasks and track your progress.</p>
        </div>
        <button type="button" className="btn btn-primary" disabled={loading} onClick={handleExtract}>
          {loading ? <Loader2 size={16} className="spin" /> : <CheckSquare size={16} />}
          {loading ? 'Extracting...' : 'Extract Action Items'}
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError('')} />

      {tasks.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Checklist ({completedCount}/{tasks.length} completed)
              {isDemo && <span className="badge">Demo Mode</span>}
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <CopyButton
                text={tasks.map((t) => `[${t.completed ? 'x' : ' '}] ${t.task}`).join('\n')}
                label="Copy Checklist"
              />
              <ExportBar
                title={`Action Checklist — ${activeDoc?.filename || 'Document'}`}
                filenameBase="action_checklist"
                sections={[
                  {
                    heading: 'Action Items',
                    body: tasks.map((t) => `[${t.completed ? 'x' : ' '}] ${t.task}${t.priority ? ` (${t.priority})` : ''}`),
                  },
                ]}
              />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {tasks.map((task) => (
              <label
                key={task.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  background: task.completed ? 'var(--color-success-bg)' : 'var(--bg-subtle)',
                  border: '1px solid var(--color-border)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => toggleTask(task.id)}
                  style={{ width: 18, height: 18, marginTop: 3 }}
                />
                <div style={{ flex: 1, textDecoration: task.completed ? 'line-through' : 'none' }}>
                  {task.task}
                </div>
                <span className="badge">{task.priority || 'Medium'}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------- 7. AI READING ASSISTANT -------------------- */
export function AssistantView({ activeDoc, onGoUpload, onLoadSample, initialResult, onActionComplete }) {
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialResult) {
      setMessages([
        ...(initialResult.question ? [{ role: 'user', text: initialResult.question }] : []),
        {
          role: 'assistant',
          text: initialResult.answer,
          found: initialResult.found_in_document,
          quote: initialResult.supporting_quote,
          isDemo: initialResult.is_demo,
        },
      ]);
    }
  }, [initialResult]);

  const handleAsk = async (e) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || !activeDoc?.extracted_text) return;

    setError('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    try {
      const data = await api.askQuestion({
        text: activeDoc.extracted_text,
        question: q,
        document_id: activeDoc.document_id || null,
        filename: activeDoc.filename,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer,
          found: data.found_in_document,
          quote: data.supporting_quote,
          isDemo: data.is_demo,
        },
      ]);
      onActionComplete?.();
    } catch (err) {
      setError(err.message || 'Could not answer question.');
    } finally {
      setLoading(false);
    }
  };

  if (!activeDoc && !result) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">AI Reading Assistant</h1>
          <p className="page-subtitle">Ask questions strictly grounded in your uploaded document.</p>
        </div>
        <EmptyDocumentNotice onGoUpload={onGoUpload} onPasteSample={onLoadSample} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">AI Reading Assistant</h1>
          <p className="page-subtitle">
            Ask questions about <strong>{activeDoc?.filename || 'Saved Result'}</strong>. Answers are strictly based on the document.
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setMessages([])}>
            Clear Chat
          </button>
        )}
      </div>

      <MedicalDisclaimer visible={activeDoc?.is_medical_sensitive} />
      <ErrorBanner message={error} onDismiss={() => setError('')} />

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            minHeight: 260,
            maxHeight: 420,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            padding: 12,
            background: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
          }}
        >
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--color-text-muted)', margin: 'auto' }}>
              <MessageSquare size={28} style={{ color: 'var(--color-secondary)', marginBottom: 8 }} />
              <div>Ask a question about the document below—for example:</div>
              <div style={{ fontSize: '0.88rem', marginTop: 6 }}>
                &ldquo;What are the main deadlines or instructions?&rdquo;
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '82%',
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-md)',
                  background: m.role === 'user' ? 'var(--color-primary)' : 'var(--bg-surface)',
                  color: m.role === 'user' ? '#FFFFFF' : 'var(--color-text)',
                  border: m.role === 'user' ? 'none' : '1px solid var(--color-border)',
                }}
              >
                <div>{m.text}</div>
                {m.quote && (
                  <div
                    style={{
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: '1px solid var(--color-border)',
                      fontSize: '0.84rem',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    <CheckCircle2 size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Source quote: &ldquo;{m.quote}&rdquo;
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAsk} style={{ display: 'flex', gap: 10 }}>
          <input
            type="text"
            className="input"
            placeholder="Ask a question about this document..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            aria-label="Ask a question about the uploaded document"
          />
          <button type="submit" className="btn btn-primary" disabled={loading || !question.trim()}>
            {loading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
